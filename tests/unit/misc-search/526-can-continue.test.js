// B09 整改 r5b（N2 / G-CAND-547 第 3 段）：「可继续」只回答「还有没有未决定/待处理的待办」。
// no_match 是已判定的「无出处」，verified 是已完成——两者都不是待办；否则只剩 no_match 的
// 批次永远可点「继续反查」、每次 processed:0，任务无法收尾。
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createMiscSearchRepository } from '../../../src/server/misc-search/repository.js';

const ATTEMPTS = [{ sourceId: 'yande', status: 'ok', reason: null, candidates: [], verdict: 'none' }];

function setup(statuses, currentSha256Of = (image) => image.sha256) {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createMiscSearchRepository(db, { clock: () => 1000, currentSha256Of });
  const images = Object.keys(statuses).map((relPath) => ({ relPath, sha256: `h-${relPath}` }));
  const { batchId } = repository.createBatch({ rootPath: 'C:/misc', images });
  for (const image of repository.listImages(batchId)) {
    const entry = statuses[image.relPath];
    const status = typeof entry === 'string' ? entry : entry.status;
    if (status === 'pending') continue;
    if (status === 'verified') {
      repository.saveVerified({
        batchId,
        imageId: image.imageId,
        sourceId: 'yande',
        artist: { id: 'a1', name: 'A' },
        originalUrl: 'https://y.example/1',
        attempts: ATTEMPTS,
        notQueried: [],
      });
      continue;
    }
    repository.saveUndecided({
      batchId,
      imageId: image.imageId,
      status,
      attempts: ATTEMPTS,
      notQueried: [],
      failureReason: typeof entry === 'string'
        ? (status === 'failed' ? 'rate_limited' : null)
        : entry.failureReason,
    });
  }
  return { repository, batchId };
}

test('526 可继续判定：只剩已判定的 no_match 时不可继续（红态：修复前恒为真）', () => {
  const { repository, batchId } = setup({ 'a.png': 'verified', 'b.png': 'no_match', 'c.png': 'no_match' });
  assert.deepEqual(repository.progressOf(batchId), {
    counts: { pending: 0, verified: 1, no_match: 2, conflict: 0, failed: 0 },
    canContinue: false,
    canRestore: true,
  }, 'no_match 是已判定结果，不是待办；但仍属 G547 待人工判断，要恢复');
});

test('526 可继续判定：仍有未处理项时可继续', () => {
  const { repository, batchId } = setup({ 'a.png': 'verified', 'b.png': 'no_match', 'c.png': 'pending' });
  assert.equal(repository.progressOf(batchId).canContinue, true);
});

test('526 可继续判定：仍有待重试的失败项时可继续', () => {
  const { repository, batchId } = setup({ 'a.png': 'no_match', 'b.png': 'failed' });
  assert.equal(repository.progressOf(batchId).canContinue, true);
});

test('526 可继续判定：只剩冲突项时不可继续（已查完、推进只会 skip，人工核实走结果页冲突区）', () => {
  const { repository, batchId } = setup({ 'a.png': 'no_match', 'b.png': 'conflict' });
  assert.equal(repository.progressOf(batchId).canContinue, false);
});

test('526 可继续判定：只剩已记明「文件不在」的失败项时不可继续（文件不在＝没有查询活）', () => {
  const { repository, batchId } = setup({
    'a.png': 'no_match',
    'b.png': { status: 'failed', failureReason: 'file_missing' },
  }, (image) => (image.relPath === 'b.png' ? null : image.sha256));
  assert.equal(repository.progressOf(batchId).canContinue, false);
});

test('526 可继续判定：failed(file_missing) 的文件回来后重新可继续（推进会对它再发一次查询）', () => {
  const { repository, batchId } = setup({
    'a.png': 'no_match',
    'b.png': { status: 'failed', failureReason: 'file_missing' },
  });
  assert.equal(repository.progressOf(batchId).canContinue, true);
});

test('526 同根复用：只剩已判定行的 open 批次不是未完成任务，重新开始＝新扫描', () => {
  const { repository, batchId } = setup({ 'a.png': 'no_match' });
  const again = repository.createBatch({ rootPath: 'C:/misc', images: [{ relPath: 'a.png', sha256: 'h-a.png' }] });
  assert.equal(again.reused, false);
  assert.notEqual(again.batchId, batchId);
});
