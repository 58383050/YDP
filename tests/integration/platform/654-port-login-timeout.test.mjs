import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { httpGet } from '../../../src/server/platform/http-get.js';
import { call, fakeProxyLine, startPlatformEnv } from './_fixture.js';

test('654 代理口 Pixiv 登录首页超过 5 秒仍核验并绑定到 7911', async (t) => {
  const proxy = await fakeProxyLine(t);
  let probes = 0;
  const env = await startPlatformEnv(t, {
    browserLauncher: async ({ port, loginUrl }) => {
      assert.equal(port, 7911);
      const reply = await fetch(loginUrl);
      return {
        cookies: async () => reply.headers.get('set-cookie').split(';')[0],
        accountDetails: async () => null,
        close: async () => {},
      };
    },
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
  let flow;
  for (let i = 0; i < 100; i += 1) {
    flow = (await call(env.origin, 'GET', `/api/platform/login/${started.flowId}`)).json;
    if (flow.status === 'failed' || flow.status === 'success') break;
    await delay(100);
  }
  assert.equal(flow.status, 'success', flow.reason);
  assert.equal(probes, 2);
  assert.equal(proxy.state.connects + proxy.state.forward.length > 0, true);
  assert.equal((await call(env.origin, 'GET', endpoint)).json.name, 'pixiv-user');
  await call(env.origin, 'DELETE', endpoint);
});
