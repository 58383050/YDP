import test from 'node:test';
import assert from 'node:assert/strict';
import { historyPageRounds, toggleHistoryRound } from '../../../src/web/dashboard/task-state.js';

test('328 D007 第二页首尾轮可同时展开，不影响页内顺序', () => {
  const list = Array.from({ length: 41 }, (_, i) => 41 - i);
  const page = historyPageRounds(list, 2);
  const open = page.filter((_, i) => i === 0 || i === page.length - 1).reduce(toggleHistoryRound, []);
  assert.deepEqual(open, [21, 2]);
  assert.deepEqual(page, list.slice(20, 40));
});
