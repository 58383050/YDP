// 499 定位器单元用例（G-CAND-520(2)）：提醒须携带或可安全解析为具体记录标识，
// 不以猜测 PID 或显示名称匹配另一条记录。
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHash } from '../../../src/web/shell/routes.js';

test('499 三种精确形态解析：列表、按 itemId 深链、按 sharedIssueId 深链', () => {
  assert.deepEqual(parseHash('#/review'), { page: 'review' });
  assert.deepEqual(parseHash('#/review/12'), { page: 'review', itemId: 12 });
  assert.deepEqual(parseHash('#/review/?issue=acct%3A5%3Ahomepage_404'), {
    page: 'review',
    issue: 'acct:5:homepage_404',
  });
});

test('499 定位器不猜测匹配：非精确形态一律回 home，不按名称/前缀/部分匹配定位', () => {
  for (const bad of [
    '#/review/abc',            // 非数字记录标识不猜测
    '#/review/12/pages',       // 深链后缀不猜测
    '#/review?issue=x',        // 非「/?issue=」精确形态不解析
    '#/review/?issue=',        // 空标识不猜测
    '#/review/_name_like_12',  // 显示名称不作为匹配依据
    '#/', '#', '',
  ]) {
    assert.deepEqual(parseHash(bad), { page: 'home' }, bad);
  }
});

// B04 M3（§5.4）：#/dashboard＝S04 抓取仪表盘唯一入口形态；非精确形态（尾随路径/查询、
// 猜测形态）不解析——四内页切换是组件内页签（seq 271），不进入路由深链形态。
test('M3 #/dashboard 精确形态解析；尾随路径与查询回 home', () => {
  assert.deepEqual(parseHash('#/dashboard'), { page: 'dashboard' });
  for (const bad of [
    '#/dashboard/',        // 尾随斜杠不猜测
    '#/dashboard/ports',   // 深链后缀不解析（页签切换不经 hash）
    '#/dashboard/task/',   // 空任务标识不猜测（M4 精确形态见 routes-m4.test.js）
    '#/dashboard?tab=x',   // 查询串不解析
    '#/dashboardx',        // 前缀相似不匹配
  ]) {
    assert.deepEqual(parseHash(bad), { page: 'home' }, bad);
  }
});

// B09 第三段（seq 524）：杂图反查结果页＝#/misc-search 精确形态；不做第二套路由表。
test('B09 #/misc-search 精确形态解析；尾随路径/查询/前缀相似一律回 home', () => {
  assert.deepEqual(parseHash('#/misc-search'), { page: 'misc-search' });
  for (const bad of [
    '#/misc-search/',
    '#/misc-search?batch=7',
    '#/misc-search/batches/7',
    '#/misc-searchx',
  ]) {
    assert.deepEqual(parseHash(bad), { page: 'home' }, bad);
  }
});
