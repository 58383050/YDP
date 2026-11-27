// B09 整改 r4（F04）：一条规则——「同根目录 + 尚有未决行＝同一未完成任务」。
// 关批只删已决行、留未决行，所以「关批后仍有未决」就是「可继续」；继续＝把该批次重新置为
// 进行中并在原批次上推进，不新建第二批、不重写未决证据。本文件只测仓库这一份判定。
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createMiscSearchRepository } from '../../../src/server/misc-search/repository.js';

function setup() {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createMiscSearchRepository(db, { clock: () => 1000, currentSha256Of: (image) => image.sha256 });
  const { batchId } = repository.createBatch({
    rootPath: 'C:/misc',
    images: [
      { relPath: 'a.png', sha256: 'h-a' },
      { relPath: 'b.png', sha256: 'h-b' },
      { relPath: 'c.png', sha256: 'h-c' },
    ],
  });
  const [a, b, c] = repository.listImages(batchId);
  repository.saveVerified({
    batchId,
    imageId: a.imageId,
    sourceId: 'yande',
    artist: { id: 'a1', name: 'A' },
    originalUrl: 'https://y.example/1',
    attempts: [{ sourceId: 'yande', status: 'ok', reason: null, candidates: [], verdict: 'verified' }],
    notQueried: [{ sourceId: 'iqdb', reason: 'stopped_after_verified' }],
  });
  repository.saveUndecided({
    batchId,
    imageId: b.imageId,
    status: 'failed',
    attempts: [{ sourceId: 'yande', status: 'limited', reason: 'rate_limited', candidates: [], verdict: 'none' }],
    notQueried: [],
    failureReason: 'rate_limited',
  });
  repository.saveUndecided({
    batchId,
    imageId: c.imageId,
    status: 'no_match',
    attempts: [{ sourceId: 'yande', status: 'ok', reason: null, candidates: [], verdict: 'none' }],
    notQueried: [],
    failureReason: null,
  });
  return { repository, batchId };
}

test('526 可继续判定：仍有未决行＝可继续；未决清零＝不可继续', () => {
  const { repository, batchId } = setup();
  assert.deepEqual(repository.progressOf(batchId), {
    counts: { pending: 0, verified: 1, no_match: 1, conflict: 0, failed: 1 },
    canContinue: true,
    canRestore: true,
  }, '进行中且尚有未决：可继续');

  repository.closeBatch(batchId);
  assert.equal(repository.getBatch(batchId).status, 'closed');
  assert.deepEqual(repository.progressOf(batchId), {
    counts: { pending: 0, verified: 0, no_match: 1, conflict: 0, failed: 1 },
    canContinue: true,
    canRestore: true,
  }, '关批只删已决行，留下的未决行仍可继续');
});

test('526 继续：closed 批次按原批次重新置为进行中，未决证据与检查点一字不动', () => {
  const { repository, batchId } = setup();
  repository.closeBatch(batchId);
  const before = repository.listImages(batchId);

  const reopened = repository.openBatchForContinue(batchId);
  assert.equal(reopened.id, batchId, '继续的是同一批次');
  assert.equal(reopened.rootPath, 'C:/misc');
  assert.equal(repository.getBatch(batchId).status, 'open', '继续查询时批次重新进行中');
  assert.equal(repository.getBatch(batchId).closedAt, null);

  assert.deepEqual(repository.listImages(batchId), before, '继续不重写任何未决行');
  assert.deepEqual(before.map((image) => [image.relPath, image.status]), [
    ['b.png', 'failed'],
    ['c.png', 'no_match'],
  ]);
  assert.equal(before[0].failureReason, 'rate_limited');
  assert.deepEqual(before[0].attempts.map((attempt) => [attempt.sourceId, attempt.status]), [['yande', 'limited']]);
});

test('526 继续：已进行中的批次不被重开，closed_at 不被伪造', () => {
  const { repository, batchId } = setup();
  const batch = repository.openBatchForContinue(batchId);
  assert.equal(batch.id, batchId);
  assert.equal(repository.getBatch(batchId).status, 'open');
  assert.equal(repository.getBatch(batchId).closedAt, null);
});

test('526 继续：不存在的批次仍如实报 batch_not_found', () => {
  const { repository } = setup();
  assert.throws(() => repository.openBatchForContinue(999), { status: 404, message: 'batch_not_found' });
});

test('526 同根复用：同根目录的 open 未完成任务仍复用同一批次（r3 语义不回退）', () => {
  const { repository, batchId } = setup();
  const again = repository.createBatch({
    rootPath: 'C:/misc',
    images: [
      { relPath: 'a.png', sha256: 'h-a' },
      { relPath: 'b.png', sha256: 'h-b' },
      { relPath: 'c.png', sha256: 'h-c' },
    ],
  });
  assert.deepEqual(again, { batchId, total: 3, reused: true });
  assert.equal(repository.listBatches().length, 1);
});

// 「开始反查」在 closed 批次上仍是「按当前目录开一次新扫描」：关批已删已决行、留下的未决行
// 由「继续反查」在原批次上推进。两条路径各有唯一归属，不互相顶替。
test('526 开始反查：同根目录的 closed 批次不参与复用，新扫描是新批次；旧批次未决行原样保留', () => {
  const { repository, batchId } = setup();
  repository.closeBatch(batchId);

  const fresh = repository.createBatch({ rootPath: 'C:/misc', images: [{ relPath: 'a.png', sha256: 'h-a' }] });
  assert.equal(fresh.reused, false);
  assert.notEqual(fresh.batchId, batchId);
  assert.equal(repository.listBatches().length, 2);
  assert.deepEqual(
    repository.listImages(batchId).map((image) => [image.relPath, image.status]),
    [['b.png', 'failed'], ['c.png', 'no_match']],
    '旧批次的未决证据不被新扫描冲掉',
  );
  assert.equal(repository.getBatch(batchId).status, 'closed');
});
