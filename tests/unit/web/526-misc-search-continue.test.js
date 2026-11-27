// B09 整改 r4（F04）：页面的「继续」与恢复选择必须与服务端同一份判定对齐。
// 恢复目标只按服务端交出的 canContinue 选；「继续反查」在可继续的 closed 批次上可用，
// 且继续动作只走已有的 advanceBatch，不新增第二套推进入口。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { resumableBatchOf } from '../../../src/web/misc-search/page-restore.js';

const DIR = path.resolve(import.meta.dirname, '../../../src/web/misc-search');
const read = (name) => fs.readFileSync(path.join(DIR, name), 'utf8');

const batch = (batchId, status, canContinue) => ({
  batchId,
  status,
  canContinue,
  canRestore: canContinue,
  counts: { pending: 0, verified: 0, no_match: 0, conflict: 0, failed: 0 },
});

test('526 恢复目标：只选服务端判定可恢复的批次，最近优先，且不按 status 另算一遍', () => {
  assert.equal(resumableBatchOf([]), null);
  assert.equal(resumableBatchOf([batch(1, 'open', false)]), null, '未决清零的批次不是待续任务');

  const olderOpen = batch(1, 'open', true);
  const newerDone = batch(3, 'open', false);
  assert.equal(resumableBatchOf([olderOpen, newerDone]).batchId, 1);

  const newerOpen = batch(4, 'open', true);
  assert.equal(resumableBatchOf([olderOpen, newerOpen, newerDone]).batchId, 4, '取最近的可继续批次');

  const closedTodo = batch(5, 'closed', true);
  assert.equal(resumableBatchOf([closedTodo, newerDone]).batchId, 5, 'closed 但仍有未决＝可继续目标');
});

test('526 继续按钮：可继续即可推进，只有 data 为空才禁用；不再按 status !== open 禁用', () => {
  const page = read('MiscSearchPage.vue');
  const advanceButton = page.slice(
    page.indexOf('data-testid="misc-search-advance"') - 200,
    page.indexOf('>继续反查<'),
  );
  assert.match(advanceButton, /:disabled="busy \|\| data === null \|\| !data\.canContinue"/,
    '继续反查按服务端 canContinue 判定，closed 但未决仍在时可点');
  assert.doesNotMatch(advanceButton, /data\.status !== 'open'/, '页面不另算批次状态');

  const closeButton = page.slice(
    page.indexOf('data-testid="misc-search-close"') - 200,
    page.indexOf('>关闭批次<'),
  );
  assert.match(closeButton, /data\.status !== 'open'/, '关闭仍只对进行中批次成立');
});

test('526 继续动作：页面继续只调 advanceBatch，不新建批次', () => {
  const page = read('MiscSearchPage.vue');
  const advanceMethod = page.slice(page.indexOf('    advance() {'), page.indexOf('    close() {'));
  assert.match(advanceMethod, /advanceBatch\(this\.data\.batchId, 20\)/);
  assert.doesNotMatch(advanceMethod, /createBatch/, '继续不是「新建第二批」');
});
