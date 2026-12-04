import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { httpGet } from '../../../src/server/platform/http-get.js';
import { call, fakeProxyLine, startPlatformEnv } from './_fixture.js';

test('1098 / CLOSING-12: 7911 在 Node 首页 403 时只接受同会话的浏览器登录身份', async (t) => {
  const proxy = await fakeProxyLine(t);
  const probes = [];
  const env = await startPlatformEnv(t, {
    async request(url, { egress, headers, ...options }) {
      assert.deepEqual(egress, { kind: 'port', port: 7911 });
      const response = await httpGet(url, {
        ...options,
        headers: { ...headers, 'x-test-client': 'node' },
        egress: { kind: 'proxy', url: proxy.url },
      });
      probes.push(response.status);
      return response;
    },
  });
  env.fakeP.state.nodeHomeForbidden = true;
  const endpoint = '/api/platform/ports/7911/account';

  for (const scenario of [
    { name: '已登录且会话一致', mode: 'ok', account: { accountUid: '777', name: 'pixiv-user', email: null } },
    { name: '浏览器未登录', mode: 'nologin', account: null },
    { name: '浏览器账号 UID 不符', mode: 'mismatch', account: null },
    { name: '浏览器更换了同 UID 会话', mode: 'ok', homeCookie: '777_rotated', account: null },
  ]) {
    await t.test(scenario.name, async () => {
      const { mode, homeCookie, account } = scenario;
      Object.assign(env.fakeP.state, { mode, homeCookie });
      probes.length = 0;
      env.fakeP.requests.length = 0;
      try {
        const started = await call(env.origin, 'POST', endpoint);
        assert.equal(started.status, 200);
        let flow;
        for (let i = 0; i < 100; i += 1) {
          flow = (await call(env.origin, 'GET', `/api/platform/login/${started.json.flowId}`)).json;
          if (flow.status === 'success' || flow.status === 'failed') break;
          await delay(20);
        }
        assert.equal(flow.status, account ? 'success' : 'failed', flow.reason);
        assert.equal(flow.reason, account ? null : 'status_403');
        assert.deepEqual((await call(env.origin, 'GET', endpoint)).json, account);
        assert.deepEqual(probes, [403]);
        const homeVisits = env.fakeP.requests.filter(({ path }) => path === '/');
        assert.deepEqual(homeVisits.map(({ cookie }) => cookie), ['PHPSESSID=777_sid-ok-1', 'PHPSESSID=777_sid-ok-1']);
      } finally {
        await call(env.origin, 'DELETE', endpoint);
      }
    });
  }
});
