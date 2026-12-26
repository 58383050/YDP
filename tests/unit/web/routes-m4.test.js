// B04 M4 §5.4 / seq 123/1008 待依赖闭合：任务深链精确形态 + TARGETS.task。
// 499 纪律：只解析精确 hash，额外路径段/查询尾/非数字一律回 home，不猜测匹配另一条记录。
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHash, openTarget } from '../../../src/web/shell/routes.js';

test('§5.4 已退场 #/dashboard/task/:id 统一回退 home，不猜测匹配', () => {
  assert.deepEqual(parseHash('#/dashboard/task/123'), { page: 'home' });
  assert.deepEqual(parseHash('#/dashboard/task/123/extra'), { page: 'home' }, '尾随路径回 home');
  assert.deepEqual(parseHash('#/dashboard/task/123?x=1'), { page: 'home' }, '查询尾回 home');
  assert.deepEqual(parseHash('#/dashboard/task/abc'), { page: 'home' }, '非数字回 home');
  assert.deepEqual(parseHash('#/dashboard/task/'), { page: 'home' });
});

test('§5.4 openTarget：已退场 task 返回 null；review 目标保持可用', () => {
  assert.equal(openTarget('task', 12), null);
  assert.equal(openTarget('task', 0), null);
  assert.equal(openTarget('review', 'acct:5:homepage_404'), '#/review/?issue=acct%3A5%3Ahomepage_404');
  assert.equal(openTarget('notification', 'e1'), null);
  assert.equal(openTarget('unknown', 1), null);
});

test('§5.4 S04 入口形态不受影响；parseHash 不猜测非法路径', () => {
  assert.deepEqual(parseHash('#/dashboard'), { page: 'dashboard' });
  for (const bad of ['#/dashboard/', '#/dashboardx', '#/dashboard/task/1', '#/dashboard/task/1/', '#/dashboard/task/1/2']) {
    assert.deepEqual(parseHash(bad), { page: 'home' }, bad);
  }
});
