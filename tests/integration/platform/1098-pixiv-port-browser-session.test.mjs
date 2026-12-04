import test from 'node:test';
import assert from 'node:assert/strict';
import { httpGet } from '../../../src/server/platform/http-get.js';
import { call, fakeProxyLine, startPlatformEnv } from './_fixture.js';

test('1098 Pixiv port verification reports 403 and retries only after explicit import', async (t) => {
  const proxy = await fakeProxyLine(t);
  const probes = [];
  const env = await startPlatformEnv(t, {
    async request(url, { egress, ...options }) {
      assert.deepEqual(egress, { kind: 'port', port: 7911 });
      const response = await httpGet(url, { ...options, egress: { kind: 'proxy', url: proxy.url } });
      probes.push(response.status);
      return response;
    },
  });
  const endpoint = '/api/platform/ports/7911/account';
  const { json: flow } = await call(env.origin, 'POST', endpoint);
  const submit = () => call(env.origin, 'POST', endpoint, { flowId: flow.flowId, cookie: 'PHPSESSID=777_sid-ok-1' });
  env.fakeP.state.homeForbidden = true;
  assert.equal((await submit()).json.reason, 'status_403');
  assert.equal((await call(env.origin, 'GET', endpoint)).json, null);
  env.fakeP.state.homeForbidden = false;
  assert.equal((await submit()).json.status, 'success');
  assert.equal((await call(env.origin, 'GET', endpoint)).json.accountUid, '777');
  assert.deepEqual(probes, [403, 200]);
});
