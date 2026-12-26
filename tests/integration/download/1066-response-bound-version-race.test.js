import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadIntegrationFixture, tick } from './_fixture.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';
import { createDownloadDomain } from '../../../src/server/download/domain.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { createAdmission } from '../../../src/server/platform/works/admission.js';
import { activateSession } from '../../../src/server/platform/sessions.js';

async function until(predicate) {
  for (let index = 0; index < 800; index += 1) {
    if (await predicate()) return true;
    await tick();
  }
  return false;
}

async function runRace(t, oldResponse) {
  const start = Promise.withResolvers();
  const release = Promise.withResolvers();
  let returnOld = true;
  const urls = [
    'https://i.pximg.net/img-original/old/910_p0.jpg',
    'https://i.pximg.net/img-original/new/910_p0.jpg',
  ];
  const fixture = downloadIntegrationFixture(t, {
    resolveCard: async () => ({ artistId: 1, artistName: '画师甲', sourcePid: '910', url: urls[0], contentKey: null }),
    transfer: async () => ({ bytes: Buffer.from([1, 2, 3]) }),
  });
  fixture.db.prepare("INSERT OR IGNORE INTO artist(id,status) VALUES (1,'confirmed')").run();
  fixture.db.prepare("INSERT INTO artist_name (artist_id,name,kind,source) VALUES (1,?,'current','manual')").run('画师甲');
  fixture.library.repo.upsertFolder({ artistId: 1, relPath: '画师甲' });
  const admit = createAdmission(fixture.db).admitSourceRecord;
  const firstVersion = admit({ source: 'P', sourcePid: '910', pages: [{ resolution: '1800x800' }] }, { now: 1 });
  const crawlRepo = createCrawlRepository(fixture.db);
  const round = crawlRepo.createRound({ batchId: 'response-bound-version', kind: 'incremental', startedAt: 3 });
  const workRow = crawlRepo.recordWork({ roundId: round.id, source: 'P', workId: firstVersion.workId, artistId: 1, releaseState: 'candidate', now: 3 });
  crawlRepo.setWorkReleaseState(workRow.id, 'released');
  const reads = createWaterfallDomain({
    db: fixture.db, identityRepo: fixture.identityRepo, crawlRepo,
    libraryRepo: fixture.library.repo, adapterRegistry: createAdapterRegistry(fixture.db),
  }).repository;
  fixture.service.start();
  const req = { workId: firstVersion.workId, pageKey: 'p0' };
  activateSession({ platform: 'P', accountUid: 'fixture', username: 'fixture', cookies: 'fixture' });
  const domain = createDownloadDomain({
    db: fixture.db, library: fixture.library, identityRepo: fixture.identityRepo,
    waterfallOf: () => reads,
    clients: () => ({ async fetchIllustPages(pid) {
      assert.equal(pid, '910');
      if (returnOld) {
        start.resolve();
        await release.promise;
      }
      if (oldResponse) return { ok: true, pages: [{ originUrl: urls[0], width: 1800, height: 800 }] };
      return { ok: true, pages: [{ originUrl: urls[1], width: 2000, height: 900 }] };
    } }),
    clock: () => 12, headersOf: () => ({}),
    pending: { intake: () => false, discardForArtist() {} },
  });
  const waiting = domain.requestCard(req);
  await Promise.race([start.promise, waiting.then(() => { throw new Error('source request not reached'); })]);
  // 先让选源真正进入网络等待，再由并行下载落旧版。已在盘时会在选源前本地完成。
  const first = await fixture.service.requestCard(req);
  assert.ok(await until(() => fixture.repo.getTask(first.task.id)?.status === 'completed'));
  assert.equal(fixture.repo.getTask(first.task.id).version_id, firstVersion.versionIds[0]);
  const secondVersion = admit({ source: 'P', sourcePid: '910', pages: [{ resolution: '2000x900' }] }, { now: 4 });
  assert.equal(secondVersion.result, 'versioned');
  returnOld = false;
  release.resolve();
  const raced = await waiting;
  if (oldResponse) {
    assert.equal(raced.reason, 'local_complete');
    return;
  }
  assert.equal(raced.created, true);
  assert.equal(raced.task.version_id, secondVersion.versionIds[0]);
  assert.equal(raced.task.url, urls[1]);
  assert.equal(createVersions(fixture.db).versionRows(firstVersion.workId).length, 2);
}

test('1066 选源响应晚于新版准入时，响应携带的新尺寸仍绑定新版任务', async (t) => {
  await runRace(t, false);
});

test('1066 响应仍指向旧原图时，旧版在盘按本地完成跳过', async (t) => {
  await runRace(t, true);
});
