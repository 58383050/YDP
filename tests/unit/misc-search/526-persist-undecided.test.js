import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createMiscSearchRepository } from '../../../src/server/misc-search/repository.js';
import { orderForAdvance, planQuery } from '../../../src/server/misc-search/advance-plan.js';

// 526：跨会话只留「仍有待办或未完成」的图与进度；关闭批次删已决，留未决。
// 这两条断言都只读 020 两张表，不碰图库表（不越界删正式数据）。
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
      { relPath: 'd.png', sha256: 'h-d' },
    ],
  });
  return { db, repository, batchId };
}

test('526 新建批次：逐图 pending，进度可跨会话读回', () => {
  const { repository, batchId } = setup();
  const images = repository.listImages(batchId);
  assert.deepEqual(images.map((image) => [image.relPath, image.status]), [
    ['a.png', 'pending'],
    ['b.png', 'pending'],
    ['c.png', 'pending'],
    ['d.png', 'pending'],
  ]);
  assert.deepEqual(repository.countByStatus(batchId), {
    pending: 4, verified: 0, no_match: 0, conflict: 0, failed: 0,
  });
});

test('526 未决原因与检查点分别落库：失败不等于无命中', () => {
  const { repository, batchId } = setup();
  const [a, b, c] = repository.listImages(batchId);
  repository.saveVerified({
    batchId,
    imageId: a.imageId, sourceId: 'yande', artist: { id: 'a1', name: 'A' }, originalUrl: 'https://y.example/1',
    attempts: [{ sourceId: 'yande', status: 'ok', reason: null, candidates: [], verdict: 'verified' }],
    notQueried: [
      { sourceId: 'iqdb', reason: 'stopped_after_verified' },
      { sourceId: 'saucenao', reason: 'stopped_after_verified' },
    ],
  });
  repository.saveUndecided({
    batchId,
    imageId: b.imageId, status: 'failed',
    attempts: [{ sourceId: 'iqdb', status: 'limited', reason: 'rate_limited', candidates: [], verdict: 'none' }],
    notQueried: [{ sourceId: 'saucenao', reason: 'stopped_after_verified' }],
    failureReason: 'rate_limited',
  });
  repository.saveUndecided({
    batchId,
    imageId: c.imageId, status: 'no_match',
    attempts: [{ sourceId: 'yande', status: 'ok', reason: null, candidates: [], verdict: 'none' }],
    notQueried: [],
    failureReason: null,
  });

  const rows = repository.listImages(batchId);
  assert.equal(rows[1].status, 'failed');
  assert.equal(rows[1].failureReason, 'rate_limited');
  assert.equal(rows[1].attempts[0].status, 'limited');
  assert.deepEqual(rows[1].notQueried, [{ sourceId: 'saucenao', reason: 'stopped_after_verified' }]);
  assert.equal(rows[2].status, 'no_match');
  assert.equal(rows[2].failureReason, null, '服务失败不得写成无命中，反之亦然');
  assert.equal(rows[0].verifiedArtist.id, 'a1');
  assert.deepEqual(rows[0].attempts.map((attempt) => attempt.sourceId), ['yande'], '已决行仍留逐站查询状态');
  assert.deepEqual(rows[0].notQueried.map((entry) => entry.sourceId), ['iqdb', 'saucenao'], '停搜站点如实未查');
});

test('526 关闭批次：删已核实且已完成，保留未决项与批次进度', () => {
  const { repository, batchId } = setup();
  const [a, b, c] = repository.listImages(batchId);
  repository.saveVerified({
    batchId,
    imageId: a.imageId, sourceId: 'yande', artist: { id: 'a1', name: 'A' }, originalUrl: 'https://y.example/1',
    attempts: [], notQueried: [],
  });
  repository.saveUndecided({ batchId, imageId: b.imageId, status: 'conflict', attempts: [], notQueried: [], failureReason: null });
  repository.saveUndecided({ batchId, imageId: c.imageId, status: 'failed', attempts: [], notQueried: [], failureReason: 'timeout' });

  const result = repository.closeBatch(batchId);
  assert.deepEqual(result, { removed: 1, remaining: 3, batchKept: true });
  const kept = repository.listImages(batchId);
  assert.deepEqual(kept.map((image) => [image.relPath, image.status]), [
    ['b.png', 'conflict'],
    ['c.png', 'failed'],
    ['d.png', 'pending'],
  ]);
  assert.equal(repository.getBatch(batchId).status, 'closed');
});

test('526 全部已决时关闭批次：批次一并消失，不留空壳历史', () => {
  const { repository, batchId } = setup();
  for (const image of repository.listImages(batchId)) {
    repository.saveVerified({
      batchId,
      imageId: image.imageId, sourceId: 'yande', artist: { id: 'a1', name: 'A' }, originalUrl: 'https://y.example/1',
      attempts: [], notQueried: [],
    });
  }
  const result = repository.closeBatch(batchId);
  assert.deepEqual(result, { removed: 4, remaining: 0, batchKept: false });
  assert.equal(repository.getBatch(batchId), null);
});

test('526 内容变更不复用旧结论：重置只清本图，指纹同步换新', () => {
  const { repository, batchId } = setup();
  const [a, b] = repository.listImages(batchId);
  repository.saveVerified({
    batchId,
    imageId: a.imageId, sourceId: 'yande', artist: { id: 'a1', name: 'A' }, originalUrl: 'https://y.example/1',
    attempts: [], notQueried: [],
  });
  repository.saveVerified({
    batchId,
    imageId: b.imageId, sourceId: 'yande', artist: { id: 'b1', name: 'B' }, originalUrl: 'https://y.example/2',
    attempts: [], notQueried: [],
  });

  repository.resetForNewContent({ batchId, imageId: a.imageId, sha256: 'h-a2' });
  const rows = repository.listImages(batchId);
  assert.deepEqual([rows[0].status, rows[0].sha256, rows[0].verifiedArtist], ['pending', 'h-a2', null]);
  assert.equal(rows[1].status, 'verified', '别的图不受影响');
});

test('526 推进判定：限流/网络失败待重试与尚未处理都再问一次，已得结论的不静默重问', () => {
  const at = (status, sha256 = 'h-a') => ({ status, sha256, failureReason: null });
  assert.deepEqual(planQuery({ image: at('pending'), currentSha256: 'h-a' }), { action: 'query', reset: false });
  assert.deepEqual(planQuery({ image: at('failed'), currentSha256: 'h-a' }), { action: 'query', reset: false }, '失败待重试不得被永久跳过');
  assert.deepEqual(planQuery({ image: at('verified'), currentSha256: 'h-a' }), { action: 'skip' }, '已核实且内容没变＝已完成');
  assert.deepEqual(planQuery({ image: at('no_match'), currentSha256: 'h-a' }), { action: 'skip' }, '无命中等人判断，不静默重问');
  assert.deepEqual(planQuery({ image: at('conflict'), currentSha256: 'h-a' }), { action: 'skip' }, '冲突等人判断，不静默重问');
  assert.deepEqual(planQuery({ image: at('verified'), currentSha256: 'h-a2' }), { action: 'query', reset: true }, '内容变了作废旧结论');
  assert.deepEqual(planQuery({ image: at('failed'), currentSha256: 'h-a2' }), { action: 'query', reset: true }, '待重试且内容已变：先换指纹');
  assert.deepEqual(planQuery({ image: at('pending'), currentSha256: null }), { action: 'missing' }, '读不到文件不问，也不判无命中');
});

test('526 推进顺序：未问过的先问，待重试的后问；limit 小时不饿死后面的图', () => {
  const row = (relPath, ordinal, status) => ({ relPath, ordinal, status });
  const ordered = orderForAdvance([
    row('a.png', 0, 'failed'),
    row('b.png', 1, 'pending'),
    row('c.png', 2, 'failed'),
    row('d.png', 3, 'pending'),
  ]);
  assert.deepEqual(ordered.map((image) => image.relPath), ['b.png', 'd.png', 'a.png', 'c.png']);
  assert.deepEqual(orderForAdvance([]), [], '空批次不产生顺序');
});
