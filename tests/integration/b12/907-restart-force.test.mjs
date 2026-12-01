import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHandler } from '../../../src/server/http.js';
import { listenFree } from '../_listen.js';
import { createLibraryRoutes } from '../../../src/server/library/routes.js';
import { downloadIntegrationFixture, tick } from '../download/_fixture.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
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

test('907 首次 429 排队保留人工 force，恢复后仍建新任务且原图不变', async (t) => {
  let limited = false;
  const url = 'https://i.pximg.net/img-original/img/910_p0.jpg';
  const stableTransfer = async () => ({ bytes: Buffer.from([1, 2, 3]) });
  const fixture = downloadIntegrationFixture(t, {
    resolveCard: async () => ({ artistId: 1, artistName: '画师甲', sourcePid: '910', url, contentKey: null }),
    transfer: stableTransfer,
  });
  fixture.db.prepare("INSERT OR IGNORE INTO artist(id,status) VALUES (1,'confirmed')").run();
  fixture.db.prepare("INSERT INTO artist_name (artist_id,name,kind,source) VALUES (1,?,'current','manual')").run('画师甲');
  const admit = createAdmission(fixture.db).admitSourceRecord;
  const firstVersion = admit({ source: 'P', sourcePid: '910', pages: [{ resolution: '1800x800' }] }, { now: 1 });
  const crawlRepo = createCrawlRepository(fixture.db);
  const round = crawlRepo.createRound({ batchId: 'deferred-force', kind: 'incremental', startedAt: 3 });
  const workRow = crawlRepo.recordWork({ roundId: round.id, source: 'P', workId: firstVersion.workId, artistId: 1, releaseState: 'candidate', now: 3 });
  crawlRepo.setWorkReleaseState(workRow.id, 'released');
  const reads = createWaterfallDomain({
    db: fixture.db, identityRepo: fixture.identityRepo, crawlRepo,
    libraryRepo: fixture.library.repo, adapterRegistry: createAdapterRegistry(fixture.db),
  }).repository;
  fixture.service.start();
  const req = { workId: firstVersion.workId, pageKey: 'p0' };
  const first = await fixture.service.requestCard(req);
  assert.ok(await until(() => fixture.repo.getTask(first.task.id)?.status === 'completed'));
  activateSession({ platform: 'P', accountUid: 'fixture', username: 'fixture', cookies: 'fixture' });

  let importing = false;
  const newDomain = () => createDownloadDomain({
    db: fixture.db, library: fixture.library, identityRepo: fixture.identityRepo,
    waterfallOf: () => reads,
    clients: () => ({
      async fetchIllustPages(pid) {
        assert.equal(pid, '910');
        if (limited) return { ok: false, outcome: 'http_429' };
        return { ok: true, pages: [{ originUrl: url, width: 1800, height: 800 }] };
      },
    }),
    clock: () => 12, headersOf: () => ({}),
    isImportPending: () => importing,
    transfer: stableTransfer,
    pending: { intake: () => false, discardForArtist() {} },
  });
  const domain = newDomain();
  t.after(() => domain.stop());
  const routes = createLibraryRoutes({ services: { ...fixture.library, download: domain } });
  const server = http.createServer(createHandler({ routes, staticRoot: null }));
  const port = await listenFree(server);
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });

  const automatic = await domain.requestCard(req);
  assert.equal(automatic.reason, 'local_complete', '自动路径仍跳过已拥有');
  const relPath = fixture.repo.getTask(first.task.id).target_rel_path;
  const originalPath = path.join(fixture.library.pathConfig.root(), relPath);
  const original = fs.readFileSync(originalPath);

  limited = true;
  const response = await fetch(`http://127.0.0.1:${port}/api/library/redownload`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ relPath, force: true }),
  });
  const result = await response.json();
  assert.equal(result.deferred, true);

  assert.ok(fixture.repo.getDeferred(req), '首轮 429 已真实写入 SQLite');
  importing = true;
  await new Promise((resolve) => setTimeout(resolve, 3250));
  assert.ok(fixture.repo.getDeferred(req), '旧实例停止接单，持久等待行保留');
  importing = false;
  limited = false;
  const restarted = newDomain();
  t.after(() => restarted.stop());
  restarted.start();
  const deadline = Date.now() + 8000;
  while (fixture.repo.getDeferred(req) && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  assert.equal(!!fixture.repo.getDeferred(req), false, '恢复后排队行必须被消费');
  console.log(JSON.stringify({ waiting: Boolean(fixture.repo.getDeferred(req)),
    tasks: fixture.repo.listTasks().length, originalIntact: fs.readFileSync(originalPath).equals(original) }));
  assert.equal(fixture.repo.listTasks().length, 2, '人工 force 意图必须建第二个任务');
  assert.deepEqual(fs.readFileSync(originalPath), original, '原图字节保留');
});
