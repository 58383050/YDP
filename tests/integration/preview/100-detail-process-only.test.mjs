// seq 100（G-CAND-106）：离开未完详情队列是当前进程内临时状态；进程退出清空，不写持久
// 任务记录、不跨重启重建；重新启动后只有用户再次打开该页才触发新请求。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDetailQueue } from '../../../src/server/preview/detail-queue.js';
import { controlledFetch, expectPending } from '../../unit/preview/_detail-helpers.js';

test('100 退出清空等待项；新进程实例不重建历史页', async () => {
  const src = controlledFetch();
  const queue = createDetailQueue({ fetchDetail: src.fetchDetail });
  const running = queue.open({ workId: 1 });
  const running2 = queue.open({ workId: 2 });
  const waiting = queue.open({ workId: 3 });
  queue.leave({ workId: 3 });
  await expectPending(waiting);
  assert.deepEqual(Object.keys(queue).sort(), ['clear', 'leave', 'open', 'status']);

  queue.clear();
  assert.deepEqual(await waiting, { ok: false, reason: 'cleared' });
  src.calls[0].resolve({ ok: true, body: Buffer.from([1]) });
  assert.equal((await running).ok, true, '已开始任务按进程终止前的既有路径收口');
  src.calls[1].resolve({ ok: true, body: Buffer.from([2]) });
  await running2;

  const nextProcess = controlledFetch();
  const restarted = createDetailQueue({ fetchDetail: nextProcess.fetchDetail });
  assert.equal(nextProcess.calls.length, 0, '重启不自动续抓历史打开页');
  const opened = restarted.open({ workId: 2 });
  assert.equal(nextProcess.calls.length, 1, '只有用户再次打开才触发新请求');
  nextProcess.calls[0].resolve({ ok: true });
  await opened;
});
