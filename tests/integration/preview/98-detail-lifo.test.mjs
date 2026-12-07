// seq 98（G-CAND-104）：离开详情队列对尚未启动任务严格后进先出；不设等待年龄晋升、
// FIFO 轮转、时间阈值或旧任务保留名额等防饥饿例外。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDetailQueue } from '../../../src/server/preview/detail-queue.js';
import { controlledFetch, expectPending } from '../../unit/preview/_detail-helpers.js';

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

test('98 严格 LIFO：最近离开者先启动，老等待项不会因年龄晋升', async () => {
  const src = controlledFetch();
  const queue = createDetailQueue({ fetchDetail: src.fetchDetail });
  const running1 = queue.open({ workId: 1 });
  const running2 = queue.open({ workId: 2 });
  // 两路占满预算；C 先离开、D 后离开。
  const c = queue.open({ workId: 3 });
  queue.leave({ workId: 3 });
  const d = queue.open({ workId: 4 });
  queue.leave({ workId: 4 });
  await expectPending(c);
  await expectPending(d);

  src.calls[0].resolve({ ok: true, body: Buffer.from([1]) });
  await running1;
  await tick();
  assert.deepEqual(src.calls.map((call) => call.workId), [1, 2, 4], '最近离开的 D 先于更早的 C');

  // E 后加入：C 仍不被年龄晋升，E 先启动。
  const e = queue.open({ workId: 5 });
  queue.leave({ workId: 5 });
  src.calls[1].resolve({ ok: true, body: Buffer.from([2]) });
  await running2;
  await tick();
  assert.deepEqual(src.calls.map((call) => call.workId), [1, 2, 4, 5]);
  src.calls[2].resolve({ ok: true, body: Buffer.from([4]) });
  await d;
  await tick();
  assert.deepEqual(src.calls.map((call) => call.workId), [1, 2, 4, 5, 3], 'C 最后启动，无防饥饿例外');
  src.calls[3].resolve({ ok: true, body: Buffer.from([5]) });
  src.calls[4].resolve({ ok: true, body: Buffer.from([3]) });
  await Promise.all([c, e]);
});
