// seq 99（G-CAND-105）：多页作品只有用户实际打开过且离开时仍未完成的页进入专属 LIFO；
// 未打开页不加入；普通预取不等于打开详情；同一页重复打开不叠加等待项。
import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../helpers/server-contract.mjs';
import { createDetailQueue } from '../../../src/server/preview/detail-queue.js';
import { controlledFetch, expectPending } from '../../unit/preview/_detail-helpers.js';

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

// 说明：本用例强依赖 controlledFetch 在途 Promise 栅栏验证多页专属 LIFO 出队顺序，
// 无法由无注入黑盒进程确定性触发，故保留详情队列夹具验证。
test('99 只把实际打开的页入队，未打开的其他页不加入', async () => {
  const src = controlledFetch();
  const queue = createDetailQueue({ fetchDetail: src.fetchDetail });
  const r1 = queue.open({ workId: 1 });
  const r2 = queue.open({ workId: 2 });
  const p0 = queue.open({ workId: 3, pageKey: 'p0' });
  queue.leave({ workId: 3, pageKey: 'p0' });
  const p1 = queue.open({ workId: 3, pageKey: 'p1' });
  queue.leave({ workId: 3, pageKey: 'p1' });
  await expectPending(p0);
  await expectPending(p1);
  assert.deepEqual(src.calls.map((call) => `${call.workId}:${call.pageKey}`), ['1:null', '2:null']);

  src.calls[0].resolve({ ok: true });
  await r1;
  await tick();
  assert.deepEqual(src.calls.at(-1), src.calls.find((call) => call.workId === 3 && call.pageKey === 'p1'), 'p1 最近离开先启动');
  assert.equal(src.calls.some((call) => call.pageKey === 'p2'), false, '未打开的 p2 不加入');
  src.calls[1].resolve({ ok: true });
  await r2;
  await tick();
  src.calls.find((call) => call.workId === 3 && call.pageKey === 'p1').resolve({ ok: true });
  await p1;
  src.calls.find((call) => call.workId === 3 && call.pageKey === 'p0').resolve({ ok: true });
  await p0;
});

test('99 预取不进入详情队列；同一页重复打开不叠加任务', async (t) => {
  const src = controlledFetch();
  const queue = createDetailQueue({ fetchDetail: src.fetchDetail });
  const opened = queue.open({ workId: 7, pageKey: 'p0' });
  queue.leave({ workId: 7, pageKey: 'p0' });
  const reopened = queue.open({ workId: 7, pageKey: 'p0' });
  assert.equal(src.calls.length, 1, '重复打开复用同一任务');
  src.calls[0].resolve({ ok: true });
  assert.equal(await opened, await reopened);

  const srv = await startServer(t);
  assert.equal((await srv.request('GET', '/api/artist-panel')).status, 200);
  const bad = await srv.request('POST', '/api/preview/prefetch', { workId: 'bad', pageKey: 'p1' });
  assert.equal(bad.status, 400);
  const prefetch = await srv.request('POST', '/api/preview/prefetch', { workId: 7, pageKey: 'p1' });
  assert.equal(prefetch.status, 200);
  assert.deepEqual(prefetch.body, { ok: true });
  const status = await srv.request('GET', '/api/preview/detail/status?workId=7&pageKey=p1');
  assert.equal(status.status, 200);
  assert.equal(status.body.state, 'idle', '预取不得进入详情队列');
});
