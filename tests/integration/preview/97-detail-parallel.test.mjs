// seq 97（G-CAND-103）：离开后的详情 LIFO 队列允许独立受控并行；已开始的详情任务
// 不因后来者入队被中断；LIFO 只决定尚未启动任务的选择顺序。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDetailQueue } from '../../../src/server/preview/detail-queue.js';
import { controlledFetch, expectPending } from '../../unit/preview/_detail-helpers.js';

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

test('97 受控并行：两路已开始，第三路等待；已开始任务不被后来者取消', async () => {
  const src = controlledFetch();
  const queue = createDetailQueue({ fetchDetail: src.fetchDetail });
  const a = queue.open({ workId: 1 });
  const b = queue.open({ workId: 2 });
  const c = queue.open({ workId: 3 });
  assert.deepEqual(src.calls.map((call) => call.workId), [1, 2]);
  await expectPending(c);

  // 后来者入队不中断已开始的 1、2
  queue.leave({ workId: 1 });
  assert.equal(src.calls.length, 2);
  src.calls[0].resolve({ ok: true, body: Buffer.from([1]) });
  await a;
  await tick();
  assert.deepEqual(src.calls.map((call) => call.workId), [1, 2, 3]);
  src.calls[1].resolve({ ok: true, body: Buffer.from([2]) });
  src.calls[2].resolve({ ok: true, body: Buffer.from([3]) });
  const [rb, rc] = await Promise.all([b, c]);
  assert.equal(rb.ok, true);
  assert.equal(rc.ok, true);
});
