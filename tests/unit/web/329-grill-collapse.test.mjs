import test from 'node:test';
import assert from 'node:assert/strict';
import { toggleHistoryRound } from '../../../src/web/dashboard/task-state.js';

test('329 D007 收起中间一轮保留相邻轮次及原状态', () => {
  const previous = Object.freeze([41, 40, 39]);
  assert.deepEqual(toggleHistoryRound(previous, 40), [41, 39]);
});
