// 728/726：无内容键换版时，队列里的旧版任务不得把回执让给新版；两版各建任务、各写文件。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { downloadIntegrationFixture, tick } from './_fixture.js';
import { createAdmission } from '../../../src/server/platform/works/admission.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { assertOriginalAdmission } from '../../../src/server/download/size-admission.js';

const clock = () => 1700000000000;

async function until(done) {
  for (let i = 0; i < 800 && !done(); i += 1) await tick();
  return done();
}

test('728 无内容键换版：在跑旧版 + 新版请求各得自己的任务与文件', async (t) => {
  const v1 = await sharp({ create: { width: 1800, height: 800, channels: 3, background: '#612233' } })
    .jpeg()
    .toBuffer();
  const v2 = await sharp({ create: { width: 2000, height: 900, channels: 3, background: '#226133' } })
    .jpeg()
    .toBuffer();
  let bytes = v1;
  let enterTransfer;
  let releaseTransfer;
  const started = new Promise((resolve) => {
    enterTransfer = resolve;
  });
  const release = new Promise((resolve) => {
    releaseTransfer = resolve;
  });
  const f = downloadIntegrationFixture(t, {
    resolveCard: async () => ({
      artistId: 1,
      artistName: '画师甲',
      sourcePid: '910',
      url: 'https://i.pximg.net/img-original/img/910_p0.jpg',
      contentKey: null,
    }),
    transfer: async () => {
      const requested = bytes;
      if (requested === v1) {
        enterTransfer();
        await release;
      }
      return { bytes: requested };
    },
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
  const row = crawlRepo.recordWork({
    roundId: round.id,
    source: 'P',
    workId: first.workId,
    artistId: 1,
    releaseState: 'candidate',
    now: clock(),
  });
  crawlRepo.setWorkReleaseState(row.id, 'released');

  f.service.start();
  const firstCard = await f.service.requestCard({ workId: first.workId, pageKey: 'p0' });
  await started;

  bytes = v2;
  const second = admitSourceRecord(
    { source: 'P', sourcePid: '910', pages: [{ resolution: '2000x900' }] },
    { now: clock() },
  );
  assert.equal(second.result, 'versioned');
  const secondCard = await f.service.requestCard({ workId: first.workId, pageKey: 'p0' });
  assert.equal(secondCard.created, true, '新版不得收到旧任务的 task_exists 回执');
  assert.notEqual(secondCard.task.id, firstCard.task.id);
  assert.notEqual(secondCard.task.target_rel_path, firstCard.task.target_rel_path);

  releaseTransfer();
  await until(
    () =>
      f.repo.getTask(firstCard.task.id).status === 'completed' &&
      f.repo.getTask(secondCard.task.id).status === 'completed',
  );
  f.controls.stop();

  assert.deepEqual(
    readFileSync(join(f.libraryRoot, firstCard.task.target_rel_path)),
    v1,
    '旧版任务写旧版字节',
  );
  assert.deepEqual(
    readFileSync(join(f.libraryRoot, secondCard.task.target_rel_path)),
    v2,
    '新版任务写新版字节',
  );
  const files = f.library.repo.listFiles(1);
  assert.equal(
    files.find((file) => file.rel_path === firstCard.task.target_rel_path).versionId,
    first.versionIds[0],
  );
  assert.equal(
    files.find((file) => file.rel_path === secondCard.task.target_rel_path).versionId,
    second.versionIds[0],
  );
});
