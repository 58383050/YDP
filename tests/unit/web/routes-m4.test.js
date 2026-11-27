// B04 M4 §5.4 / seq 123/1008 待依赖闭合：任务深链精确形态 + TARGETS.task。
// 499 纪律：只解析精确 hash，额外路径段/查询尾/非数字一律回 home，不猜测匹配另一条记录。
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHash, openTarget } from '../../../src/web/shell/routes.js';

test('§5.4 #/dashboard/task/:id 精确形态解析（四条断言）', () => {
  assert.deepEqual(parseHash('#/dashboard/task/123'), { page: 'dashboard', view: 'task', taskId: 123 });
  assert.deepEqual(parseHash('#/dashboard/task/123/extra'), { page: 'home' }, '尾随路径回 home');
  assert.deepEqual(parseHash('#/dashboard/task/123?x=1'), { page: 'home' }, '查询尾回 home');
  assert.deepEqual(parseHash('#/dashboard/task/abc'), { page: 'home' }, '非数字回 home');
  assert.deepEqual(parseHash('#/dashboard/task/'), { page: 'home' });
});

test('§5.4 TARGETS.task：B03 RowStatus.vue 的 openTarget(task) 由 null 变为可达', () => {
  assert.equal(openTarget('task', 12), '#/dashboard/task/12');
  assert.equal(openTarget('task', 0), '#/dashboard/task/0');
  // 数值 id 不做 encodeURIComponent（§5.4 原文），与 review 的共享标识形态互不牵连。
  assert.equal(openTarget('review', 'acct:5:homepage_404'), '#/review/?issue=acct%3A5%3Ahomepage_404');
  // notification 仍不注册（归 B08，seq 558）：null 反馈「该报错暂不可处理」保持不变。
  assert.equal(openTarget('notification', 'e1'), null);
  assert.equal(openTarget('unknown', 1), null);
});

test('§5.4 深链与 S04 入口形态互不影响；parseHash 不猜测', () => {
  assert.deepEqual(parseHash('#/dashboard'), { page: 'dashboard' });
  assert.deepEqual(parseHash('#/dashboard/task/1'), { page: 'dashboard', view: 'task', taskId: 1 });
  for (const bad of ['#/dashboard/', '#/dashboardx', '#/dashboard/task/1/', '#/dashboard/task/1/2']) {
    assert.deepEqual(parseHash(bad), { page: 'home' }, bad);
  }
});
