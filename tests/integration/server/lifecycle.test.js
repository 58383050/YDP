// B05 M3 S12 退出端点黑盒集成（seq 109/994）：真实服务进程——
// 顺序、SSE 关闭、在途 /api 请求 3s 排空超时、防重入 409、排空后正常退出。
import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { startMockHttp, startServer } from '../../helpers/server-contract.mjs';

test('109 常驻 SSE 关闭后无在途请求：POST /api/exit 关 SSE → 回 {ok:true} → 进程以 0 退出', async (t) => {
  const srv = await startServer(t);
  const sseRes = await fetch(`${srv.baseUrl}/api/artist-panel/stream`);
  assert.equal(sseRes.status, 200);
  const sseEnded = sseRes.text().then(() => 'ended', () => 'ended');

  const res = await srv.request('POST', '/api/exit');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { ok: true });
  assert.equal(await sseEnded, 'ended', 'SSE 已先关闭');

  const { code } = await srv.exited;
  assert.equal(code, 0, '响应写完后进程正常退出');
});

test('109 长在途 /api 请求：排空 3s 超时回 503 且存活；排空期间重入回 409；释放后正常退出', async (t) => {
  let release = null;
  let entered = null;
  const resetHold = () => {
    entered = Promise.withResolvers();
    release = Promise.withResolvers();
  };
  resetHold();

  const upstream = await startMockHttp(t, async (_req, res) => {
    entered.resolve();
    await release.promise;
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end('<html><head><title>Hold Artist - pixiv</title></head><body></body></html>');
  });

  const srv = await startServer(t, {
    env: { R275_PLATFORM_BASE_URL: upstream.baseUrl },
  });

  // 场景一：长在途请求超过 3s → 503 requests_not_drained，服务不退出且继续可响应。
  const slowReq1 = srv.request('POST', '/api/identify', { url: `${upstream.baseUrl}/profile/P/900001` }).catch(() => null);
  await entered.promise;

  const started = Date.now();
  const timeoutExit = await srv.request('POST', '/api/exit');
  assert.equal(timeoutExit.status, 503);
  assert.deepEqual(timeoutExit.body, { ok: false, error: 'requests_not_drained', pending: 2 });
  assert.ok(Date.now() - started >= 2850, '按 3s 绝对截止时间等待，不提前假报');

  const alive = await srv.request('GET', '/api/health');
  assert.equal(alive.status, 200, '排空超时后服务继续存活');
  release.resolve();
  await slowReq1;

  // 场景二：防重入——首次退出排空期间第二次得 409 exit_in_progress；慢请求释放后首次退出成功。
  resetHold();
  const slowReq2 = srv.request('POST', '/api/identify', { url: `${upstream.baseUrl}/profile/P/900002` }).catch(() => null);
  await entered.promise;

  const firstExit = srv.request('POST', '/api/exit');
  await delay(150);
  const secondExit = await srv.request('POST', '/api/exit');
  assert.equal(secondExit.status, 409);
  assert.deepEqual(secondExit.body, { ok: false, error: 'exit_in_progress' });

  release.resolve();
  await slowReq2;
  const firstRes = await firstExit;
  assert.equal(firstRes.status, 200);
  assert.deepEqual(firstRes.body, { ok: true });
  const { code } = await srv.exited;
  assert.equal(code, 0);
});
