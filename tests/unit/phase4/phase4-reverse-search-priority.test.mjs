// 第4阶段（用户 2026-12-19 裁决）：建表自动反查网络调度优先于手动杂图反查。
// 规则原文：建表反查网络调度优先级高于杂图反查；统一接入现有限流与运行可观测入口。
// 本文件只测调度排序纯函数；共享限流与可观测入口的接线在阶段到达时按真实实现重核。
// 拟定落点（阶段到达时按实际实现重新核对）：src/server/misc-search/reverse-search-priority.js
import test from 'node:test';
import assert from 'node:assert/strict';

const MODULE = new URL('../../../src/server/misc-search/reverse-search-priority.js', import.meta.url);
const load = () => import(MODULE.href);

test('第4阶段 优先级：建表自动反查排在杂图反查之前，同类保持入队顺序', async () => {
  const { orderReverseSearchTasks } = await load();
  const tasks = [
    { id: 'm1', kind: 'misc' },
    { id: 'i1', kind: 'identity' },
    { id: 'm2', kind: 'misc' },
    { id: 'i2', kind: 'identity' },
  ];
  const ordered = orderReverseSearchTasks(tasks);
  assert.deepEqual(ordered.map((task) => task.id), ['i1', 'i2', 'm1', 'm2']);
  assert.deepEqual(tasks.map((task) => task.id), ['m1', 'i1', 'm2', 'i2'], '不得改写输入队列');
});

test('第4阶段 优先级：后到的建表任务立即获得下一执行位，杂图任务不被丢', async () => {
  const { orderReverseSearchTasks } = await load();
  const waiting = [{ id: 'm1', kind: 'misc' }, { id: 'm2', kind: 'misc' }];
  const next = orderReverseSearchTasks([...waiting, { id: 'i1', kind: 'identity' }]);
  assert.equal(next[0].id, 'i1', '新到的建表任务下一轮优先');
  assert.deepEqual(next.slice(1).map((task) => task.id), ['m1', 'm2'], '杂图任务保持原有顺序继续排队');
});

test('第4阶段 优先级：排序稳定且幂等，重复调度不改变同类任务次序', async () => {
  const { orderReverseSearchTasks } = await load();
  const once = orderReverseSearchTasks([
    { id: 'm2', kind: 'misc' },
    { id: 'i2', kind: 'identity' },
    { id: 'm1', kind: 'misc' },
    { id: 'i1', kind: 'identity' },
  ]);
  const twice = orderReverseSearchTasks(once);
  assert.deepEqual(twice.map((task) => task.id), ['i2', 'i1', 'm2', 'm1']);
});
