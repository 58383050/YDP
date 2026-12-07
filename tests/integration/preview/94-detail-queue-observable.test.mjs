// seq 94 / G-CAND-100：等待中的当前高清详情必须能读到队列状态与位置，
// 而不是只有最终字节/失败结论。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDetailQueue } from '../../../src/server/preview/detail-queue.js';
import { createPreviewRoutes } from '../../../src/server/preview/routes.js';
import { controlledFetch } from '../../unit/preview/_detail-helpers.js';

test('94 当前等待与离开队列都有可观测状态和位置', async () => {
  const src = controlledFetch();
  const queue = createDetailQueue({ fetchDetail: src.fetchDetail });
  const a = queue.open({ workId: 1, pageKey: 'p0', scope: 'P:u1' });
  const b = queue.open({ workId: 2, pageKey: 'p0', scope: 'P:u1' });
  const c = queue.open({ workId: 3, pageKey: 'p0', scope: 'P:u1' });

  const running = queue.status({ workId: 1, pageKey: 'p0', scope: 'P:u1' });
  assert.equal(running.state, 'running');
  assert.equal(running.running, 2);

  const waiting = queue.status({ workId: 3, pageKey: 'p0', scope: 'P:u1' });
  assert.equal(waiting.state, 'waiting_current');
  assert.equal(waiting.position, 0);
  assert.equal(waiting.current, true);

  queue.leave({ workId: 3, pageKey: 'p0', scope: 'P:u1' });
  const left = queue.status({ workId: 3, pageKey: 'p0', scope: 'P:u1' });
  assert.equal(left.state, 'waiting_background');
  assert.equal(left.position, 1);
  assert.equal(left.current, false);

  src.calls[0].resolve({ ok: true });
  src.calls[1].resolve({ ok: true });
  await Promise.all([a, b]);
  src.calls[2].resolve({ ok: true });
  await c;
});

test('94 详情状态有生产读面 GET /api/preview/detail/status', () => {
  const routes = createPreviewRoutes({
    cache: { prefetch() {}, get() {} },
    detail: {
      open() {},
      leave() {},
      status: ({ workId }) => ({ state: workId === 7 ? 'waiting_current' : 'idle', position: 0, running: 1 }),
    },
    scopeOf: () => 'P:u1',
  });
  const statusRoute = routes.find((route) => route.method === 'GET'
    && route.path === '/api/preview/detail/status');
  assert.notEqual(statusRoute, undefined);
  const query = new URLSearchParams('workId=7&pageKey=p0');
  assert.deepEqual(statusRoute.handler({ query }), {
    state: 'waiting_current', position: 0, running: 1,
  });
});
