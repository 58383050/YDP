// B09 整改 r3（seq 526 / G-CAND-547 第 1、3 段）：跨会话重开后恢复未决待办与未完任务。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { resumableBatchOf } from '../../../src/web/misc-search/page-restore.js';

const DIR = path.resolve(import.meta.dirname, '../../../src/web/misc-search');
const read = (name) => fs.readFileSync(path.join(DIR, name), 'utf8');

// r6b：恢复目标只按服务端交出的 canRestore 选；canContinue 是「还能不能再发查询」，两件事分开。
const batch = (batchId, status, counts, canRestore) => ({
  batchId,
  status,
  canRestore,
  counts: { pending: 0, verified: 0, no_match: 0, conflict: 0, failed: 0, ...counts },
});

test('526 恢复：优先最近 open 且仍有未决项，其次保留待办的 closed 批次', () => {
  assert.equal(resumableBatchOf([]), null);
  assert.equal(resumableBatchOf([batch(1, 'open', { verified: 2 }, false)]), null, '全已决批次不是待续任务');

  const older = batch(1, 'open', { pending: 1 }, true);
  const newerVerified = batch(3, 'open', { verified: 2 }, false);
  assert.equal(resumableBatchOf([older, newerVerified]).batchId, 1);

  const newerOpen = batch(4, 'open', { pending: 2 }, true);
  assert.equal(resumableBatchOf([older, newerOpen, newerVerified]).batchId, 4, '取最近未完成批次');

  const closedTodo = batch(5, 'closed', { no_match: 1 }, true);
  assert.equal(resumableBatchOf([closedTodo, newerVerified]).batchId, 5, '关闭后保留下来的未决待办仍恢复可见');
});

test('526 恢复：只剩 no_match／conflict 的批次仍属待恢复（恢复不看 canContinue）', () => {
  const judged = { batchId: 7, status: 'closed', canRestore: true, canContinue: false, counts: {} };
  assert.equal(resumableBatchOf([judged]).batchId, 7, '要恢复给人判断，但不再发查询');
});

test('526 页面挂载即发现批次并回读，不依赖用户记住 batchId', () => {
  const page = read('MiscSearchPage.vue');
  assert.match(page, /import \{ advanceBatch, closeBatch, createBatch, listBatches, readBatch \}/);
  assert.match(page, /mounted\(\) \{\s*this\.restore\(\);/);
  assert.match(page, /restore\(\) \{/, '页面有唯一恢复入口');
  assert.match(page, /resumableBatchOf\(payload\.batches\)/, '恢复目标由 page-restore 纯函数选出');
});

test('526 pending 是独立未完区：未处理项可见且不带核实入口', () => {
  const page = read('MiscSearchPage.vue');
  assert.match(page, /<MiscPendingZone/, '页面渲染未处理区');
  assert.match(page, /\{ key: 'pending'/, '未处理区进入分区装配');
  const zone = read('MiscPendingZone.vue');
  assert.match(zone, /data-testid="misc-search-zone-pending"/);
  assert.doesNotMatch(zone, /verifyAction/, '未处理不是待核实，不伪造人工核实落点');
});
