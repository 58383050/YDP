import test from 'node:test';
import assert from 'node:assert/strict';
import { startPlatformEnv, call, pixivHomepage } from './_fixture.js';

test('262 R-24: port login and logout affect only the selected card', async (t) => {
  const launches = [];
  const probes = [];
  const env = await startPlatformEnv(t, {
    openBrowser: (url) => launches.push(url),
    request: async (url, { egress, headers }) => {
      probes.push({ port: egress.port, cookie: headers.cookie });
      if (egress.port === 8377) return {
        status: 200,
        headers: { sessionAccountUid: '8377' },
        body: '<input value="Y-8377" name="user[name]"><input name="user[email]" value="8377@example.test">',
      };
      if (egress.port !== 7907) {
        return { status: 200, body: pixivHomepage({ id: String(egress.port), name: `P-${egress.port}` }) };
      }
      return {
        status: 200,
        body: JSON.stringify({ id: String(egress.port), name: `D-${egress.port}` }),
      };
    },
  });
  const endpoint = (port) => `/api/platform/ports/${port}/account`;
  for (const port of [7911, 7912, 7907, 8377]) {
    const { status, json: flow } = await call(env.origin, 'POST', endpoint(port));
    assert.equal(status, 200);
    assert.equal(flow.status, 'awaiting');
    const platform = port === 7907 ? 'D' : port === 8377 ? 'Y' : 'P';
    const cookie = platform === 'Y' ? 'user_info=8377%3Bfixture' : platform === 'P' ? 'PHPSESSID=' + port + '_fixture' : 'sid=' + port;
    const imported = await call(env.origin, 'POST', endpoint(port), { flowId: flow.flowId, cookie });
    assert.equal(imported.json.status, 'success');
    assert.deepEqual((await call(env.origin, 'GET', endpoint(port))).json, {
      ...(platform === 'Y' ? {} : { bound: true, savedLoginState: 'valid' }),
      accountUid: String(port), name: platform + '-' + port, email: platform === 'Y' ? '8377@example.test' : null,
    });
  }
  assert.deepEqual(launches.map((url) => new URL(url).pathname), ['/login.php', '/login.php', '/login', '/user/login']);
  assert.deepEqual(probes.map(({ port, cookie }) => [port, cookie]), [
    [7911, 'PHPSESSID=7911_fixture'], [7912, 'PHPSESSID=7912_fixture'], [7907, 'sid=7907'], [8377, 'user_info=8377%3Bfixture'],
  ]);
  assert.equal((await call(env.origin, 'POST', endpoint(8377), { cookie: 'user_info=9999%3Bfixture' })).json.reason, 'identity_mismatch');
  assert.equal((await call(env.origin, 'GET', endpoint(8377))).json.accountUid, '8377');
  assert.equal((await call(env.origin, 'DELETE', endpoint(7911), { platform: 'P', accountUid: '7911' })).status, 200);
  assert.equal((await call(env.origin, 'GET', endpoint(7911))).json, null);
  assert.equal((await call(env.origin, 'GET', endpoint(7912))).json.name, 'P-7912');
  assert.equal((await call(env.origin, 'POST', endpoint(9999))).status, 404);
});
