import test from 'node:test';
import assert from 'node:assert/strict';
import { httpGet } from '../../../src/server/platform/http-get.js';
import { call, fakeProxyLine, startPlatformEnv } from './_fixture.js';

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
