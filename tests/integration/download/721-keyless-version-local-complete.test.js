// 721/726/735：无内容键版本换版时，本地旧版文件不得充当当前版的完成证据。
// r9 §5 根因：旧任务与旧文件被当作当前版本；本用例把 r9 仓外 keyless-version-* 探针转为仓内。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { downloadIntegrationFixture, tick } from './_fixture.js';
import { createAdmission } from '../../../src/server/platform/works/admission.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { assertOriginalAdmission } from '../../../src/server/download/size-admission.js';

const clock = () => 1700000000000;

async function until(done) {
  for (let i = 0; i < 800 && !done(); i += 1) await tick();
  return done();
}

function released(workId, crawlRepo, roundId) {
  const row = crawlRepo.recordWork({
    roundId,
    source: 'P',
    workId,
    artistId: 1,
    releaseState: 'candidate',
    now: clock(),
  });
  crawlRepo.setWorkReleaseState(row.id, 'released');
}

test('721 无内容键换版：旧版在盘不得触发 local_complete，新版本落盘归新版本行', async (t) => {
  const v1 = await sharp({ create: { width: 1800, height: 800, channels: 3, background: '#612233' } })
    .jpeg()
    .toBuffer();
  const v2 = await sharp({ create: { width: 2000, height: 900, channels: 3, background: '#226133' } })
    .jpeg()
    .toBuffer();
  let bytes = v1;
  const f = downloadIntegrationFixture(t, {
    resolveCard: async () => ({
      artistId: 1,
      artistName: '画师甲',
      sourcePid: '910',
      url: 'https://i.pximg.net/img-original/img/910_p0.jpg',
      contentKey: null,
    }),
    transfer: async () => ({ bytes }),
    verifyOriginal: assertOriginalAdmission,
  });
  f.db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run();
  const crawlRepo = createCrawlRepository(f.db);
  const round = crawlRepo.createRound({ batchId: 'reach', kind: 'incremental', startedAt: clock() });
  const { admitSourceRecord } = createAdmission(f.db);
  const first = admitSourceRecord(
    { source: 'P', sourcePid: '910', pages: [{ resolution: '1800x800' }] },
    { now: clock() },
  );
  assert.equal(first.result, 'independent');
  released(first.workId, crawlRepo, round.id);

  f.service.start();
  const firstCard = await f.service.requestCard({ workId: first.workId, pageKey: 'p0' });
  assert.equal(firstCard.created, true);
  await until(() => f.repo.getTask(firstCard.task.id).status === 'completed');

  const firstFile = f.library.repo
    .listFiles(1)
    .find((file) => file.rel_path === firstCard.task.target_rel_path);
  assert.equal(firstFile.versionId, first.versionIds[0], '首版文件归首版行');

  bytes = v2;
  const second = admitSourceRecord(
    { source: 'P', sourcePid: '910', pages: [{ resolution: '2000x900' }] },
    { now: clock() },
  );
  assert.equal(second.result, 'versioned', '分辨率变化＝新版本行');
  const secondCard = await f.service.requestCard({ workId: first.workId, pageKey: 'p0' });
  assert.equal(secondCard.created, true, '换版不得被旧版在盘文件短路');
  assert.notEqual(secondCard.reason, 'local_complete');
  await until(() => f.repo.getTask(secondCard.task.id).status === 'completed');
  f.controls.stop();

  const secondFile = f.library.repo
    .listFiles(1)
    .find((file) => file.rel_path === secondCard.task.target_rel_path);
  assert.equal(secondFile.versionId, second.versionIds[0], '新版文件归新版行');
  assert.deepEqual(
    readFileSync(join(f.libraryRoot, firstCard.task.target_rel_path)),
    v1,
    '旧版字节原样保留',
  );

  const domain = createWaterfallDomain({
    db: f.db,
    identityRepo: f.identityRepo,
    crawlRepo,
    libraryRepo: f.library.repo,
    adapterRegistry: createAdapterRegistry(f.db),
    clock,
  });
  const card = domain.repository.cardsOf(1).find((entry) => entry.workId === first.workId);
  assert.equal(card.downloadState, 'downloaded');
  assert.equal(card.relPath, secondCard.task.target_rel_path, '卡片当前文件＝新版行');
  assert.equal(
    readFileSync(join(f.libraryRoot, domain.repository.previewFacts(first.workId, 'p0').relPath)).equals(v2),
    true,
    '预览只读当前版字节',
  );
});
