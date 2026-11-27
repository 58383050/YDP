// seq 1 (G-CAND-01) 服务端半区：暂缓期限 1→2→4→4 个自然月与到期判定（界面半区归 M2）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { nextSnooze, isSnoozed } from '../../../src/server/notifications/snooze.js';

test('B08-1 暂缓期限按自然月 1、2、4、4 推进', () => {
  const from = new Date(2027, 0, 15, 10, 0).getTime();
  const expected = [
    [0, 1, new Date(2027, 1, 15, 10, 0)],
    [1, 2, new Date(2027, 2, 15, 10, 0)],
    [2, 3, new Date(2027, 4, 15, 10, 0)],
    [3, 4, new Date(2027, 4, 15, 10, 0)],
  ];
  for (const [previous, count, until] of expected) {
    assert.deepEqual(nextSnooze(previous, from), { count, until: until.getTime() });
  }
});

test('B08-1 月末按目标月最后一天收口', () => {
  const from = new Date(2027, 0, 31, 8, 0).getTime();
  assert.equal(nextSnooze(0, from).until, new Date(2027, 1, 28, 8, 0).getTime());
});

test('B08-1 到达期限即不再暂缓；没有记录不算暂缓', () => {
  assert.equal(isSnoozed({ until: 100 }, 99), true);
  assert.equal(isSnoozed({ until: 100 }, 100), false);
  assert.equal(isSnoozed(null, 0), false);
});
