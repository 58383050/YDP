// B05 M3 S12 退出端点集成（seq 109/994）：真实 HTTP 服务——顺序、排空判据、失败不假报成功、
// 防重入、进程退出只由 finish 触发。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createHandler } from '../../../src/server/http.js';
import { createLifecycleRoutes } from '../../../src/server/lifecycle/routes.js';
import { listenFree } from '../_listen.js';

function streamStub() {
  return {
    closed: false,
    close() {
      this.closed = true;
    },
  };
}

async function start(t, extraRoutes = []) {
  const stream = streamStub();
  let handle = null;
  const routes = [
    ...createLifecycleRoutes({ stream }, {
      getServer: () => server,
      getInflight: () => handle.inflight(),
    }),
    { method: 'GET', path: '/api/health', handler: () => ({ status: 'ok' }) },
    ...extraRoutes,
  ];
  handle = createHandler({ routes, staticRoot: null });
  const server = http.createServer(handle);
  const port = await listenFree(server);
  t.after(() => {
    server.closeAllConnections?.();
    server.close();
  });
  return { base: `http://127.0.0.1:${port}`, stream, server, handle };
}

test('109 常驻 SSE 关闭后无在途请求：先关 SSE → 回 {ok:true} → finish 后退进程', async (t) => {
  const env = await start(t);
  const realExit = process.exit;
  let exitCode = null;
  process.exit = (code) => {
    exitCode = code;
  };
  t.after(() => {
    process.exit = realExit;
  });
  const res = await fetch(`${env.base}/api/exit`, { method: 'POST' });
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.deepEqual(body, { ok: true });
  assert.equal(env.stream.closed, true, 'SSE 已先关');
  await new Promise((resolve) => setTimeout(resolve, 50));
  assert.equal(exitCode, 0, '响应写完后才退出进程');
});

test('109 有长在途请求：排空超时回 {ok:false, requests_not_drained}，进程存活、服务可继续响应', async (t) => {
  let release;
  const slow = {
    method: 'GET',
    path: '/api/slow',
    handler: () =>
      new Promise((resolve) => {
        release = resolve;
      }),
  };
  const env = await start(t, [slow]);
  const realExit = process.exit;
  let exitCode = null;
  process.exit = (code) => {
    exitCode = code;
  };
  t.after(() => {
    process.exit = realExit;
  });

  const pending = fetch(`${env.base}/api/slow`).catch(() => null);
  // 等慢请求真正进入在途计数（1 慢 + 0 退出）。
  while (env.handle.inflight() < 1) await new Promise((r) => setTimeout(r, 10));

  const started = Date.now();
  const res = await fetch(`${env.base}/api/exit`, { method: 'POST' });
  const body = await res.json();
  assert.equal(res.status, 503);
  assert.deepEqual(body, { ok: false, error: 'requests_not_drained', pending: 2 });
  assert.ok(Date.now() - started >= 2900, '按 3 s 绝对截止时间等待，不提前假报');
  assert.equal(exitCode, null, '失败不退出进程');
  // 服务仍可服务（不假报成功、不半关闭）。
  const alive = await fetch(`${env.base}/api/health`);
  assert.equal(alive.status, 200);
  release();
  await pending;
});

test('109 防重入：首次退出排空期间第二次得 exit_in_progress，不重复清理', async (t) => {
  let release;
  const slow = {
    method: 'GET',
    path: '/api/slow',
    handler: () =>
      new Promise((resolve) => {
        release = resolve;
      }),
  };
  const env = await start(t, [slow]);
  const realExit = process.exit;
  process.exit = () => {};
  t.after(() => {
    process.exit = realExit;
  });
  const pending = fetch(`${env.base}/api/slow`).catch(() => null);
  while (env.handle.inflight() < 1) await new Promise((r) => setTimeout(r, 10));
  const first = fetch(`${env.base}/api/exit`, { method: 'POST' });
  await new Promise((r) => setTimeout(r, 100));
  const second = await fetch(`${env.base}/api/exit`, { method: 'POST' });
  assert.equal(second.status, 409);
  assert.deepEqual(await second.json(), { ok: false, error: 'exit_in_progress' });
  release();
  await pending;
  const firstRes = await first;
  assert.equal(firstRes.status, 200); // 慢请求释放后排空完成，首次退出照常成功
  await new Promise((r) => setTimeout(r, 50));
});
