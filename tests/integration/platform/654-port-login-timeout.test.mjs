import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { listenFree } from '../_listen.js';
import { verifyPixivSession } from '../../../src/server/platform/accounts/pixiv-session.js';
import { createHttpTransfer } from '../../../src/server/download/transfer.js';
import { httpGet } from '../../../src/server/platform/http-get.js';
import { call, fakeProxyLine, startPlatformEnv } from './_fixture.js';

test('654 a stalled error body cannot hide proxy HTTP status or Retry-After', async context => {
  const site = createServer((request, response) => {
    response.writeHead(request.url === '/' ? 401 : 429, { 'retry-after': '7' });
    response.write('pending');
  });
  const baseUrl = `http://127.0.0.1:${await listenFree(site)}`;
  context.after(() => { site.closeAllConnections(); site.close(); });
  const proxy = await fakeProxyLine(context, { loopbackOnly: true });
  const egress = { kind: 'proxy', url: proxy.url };
  const verdict = await verifyPixivSession({
    baseUrl, uid: '777', cookies: '', egress, timeoutMs: 500, request: httpGet,
  });
  assert.equal(verdict.reason, 'requires_login');
  const transfer = createHttpTransfer({ timeoutMs: 500, get: (url, options) => httpGet(url, { ...options, egress }) });
  await assert.rejects(transfer({ url: `${baseUrl}/original` }), { message: 'download_http_429', retryAfter: '7' });
});

test('654 代理口 Pixiv 登录首页超过 5 秒仍核验并绑定到 7911', async (t) => {
  const proxy = await fakeProxyLine(t);
  let probes = 0;
  const env = await startPlatformEnv(t, {
    request: (url, { egress, ...options }) => {
      assert.deepEqual(egress, { kind: 'port', port: 7911 });
      probes += 1;
      return httpGet(url, {
        ...options,
        // First attempt times out; the retry uses the actual interactive deadline.
        timeoutMs: probes === 1 ? 100 : options.timeoutMs,
        egress: { kind: 'proxy', url: proxy.url },
      });
    },
  });
  env.fakeP.state.homeDelayMs = 5400;
  const endpoint = '/api/platform/ports/7911/account';
  const { status, json: started } = await call(env.origin, 'POST', endpoint);
  assert.equal(status, 200);
  assert.equal(started.status, 'awaiting');
  const submit = () => call(env.origin, 'POST', endpoint, {
    flowId: started.flowId, cookie: 'PHPSESSID=777_sid-ok-1',
  });
  assert.equal((await submit()).json.reason, 'timeout');
  const { json: flow } = await submit();
  assert.equal(flow.status, 'success', flow.reason);
  assert.equal(probes, 2);
  assert.equal(proxy.state.connects + proxy.state.forward.length > 0, true);
  assert.equal((await call(env.origin, 'GET', endpoint)).json.name, 'pixiv-user');
  await call(env.origin, 'DELETE', endpoint);
});
