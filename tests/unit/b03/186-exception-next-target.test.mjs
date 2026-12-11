// seq 186 / G-CAND-194：解决某画师最后人工待办后自动定位下一位待办画师。
// 相邻关系只按「变化前的真实显示序」判定：等长替换、首位/末位、当前画师不在集合内都要有确定语义，且不循环。
import test from 'node:test';
import assert from 'node:assert/strict';
import { nextExceptionTarget } from '../../../src/web/artist-panel/panel-model.js';

test('186 当前画师离开后向后定位相邻下一位，末位退前一位，不循环回顶部', () => {
  assert.equal(nextExceptionTarget([1, 2, 3], [2, 3], 1), 2);
  assert.equal(nextExceptionTarget([1, 2, 3], [1, 2], 3), 2);
  // 当前画师仍在集合内时按锚点自身命中，不移动。
  assert.equal(nextExceptionTarget([1, 2, 3], [1, 2], 1), 1);
});

test('186 等长替换（成员不同）按被移除位置向后找第一个仍在集合的画师', () => {
  assert.equal(nextExceptionTarget([1, 2, 3], [1, 3, 4], 2), 3);
  assert.equal(nextExceptionTarget([1, 2, 3], [4, 1, 3], 2), 3);
  // 整段换掉（无任何相邻成员）时不虚构定位对象。
  assert.equal(nextExceptionTarget([1, 2], [3, 4], 1), undefined);
});

test('186 集合增长不移动当前画师；真实归零或无剩余时不虚构定位对象', () => {
  assert.equal(nextExceptionTarget([1, 2], [1, 2, 3], 2), 2);
  assert.equal(nextExceptionTarget([1, 2], [], 1), undefined);
  assert.equal(nextExceptionTarget([], [1], 1), undefined);
});

test('186 当前查看画师不在变化前集合时，以刚离开的那一行为锚点', () => {
  assert.equal(nextExceptionTarget([1, 2, 3], [1, 3], 99), 3);
  assert.equal(nextExceptionTarget([1, 2, 3], [1, 2], null), 2);
});
