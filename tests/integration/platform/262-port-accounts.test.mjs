import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { startPlatformEnv, call, pixivHomepage } from './_fixture.js';

test('262 R-24: port login and logout affect only the selected card', async (t) => {
  const launches = [];
  const probes = [];
  const env = await startPlatformEnv(t, {
    browserLauncher: async ({ platform, port, loginUrl, userDataDir }) => {
      launches.push({ platform, port, userDataDir });
      return {
        cookies: async () => platform === 'P' ? `PHPSESSID=${port}_fixture` : `sid=${port}`,
        pageUrl: async () => new URL('/', loginUrl).href,
        accountDetails: async () => ({ uid: String(port), username: `${platform}-${port}`, email: `${port}@example.test` }),
        close: async () => {},
      };
    },
    request: async (url, { egress, headers }) => {
      probes.push({ port: egress.port, cookie: headers.cookie });
      if (probes.length === 1) {
        await delay(35);
        return { status: 200, body: pixivHomepage(null) };
      }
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
    for (let i = 0; i < 100; i += 1) {
      if (env.login.getFlow(flow.flowId)?.status === 'success') break;
      await delay(10);
    }
    const platform = port === 7907 ? 'D' : port === 8377 ? 'Y' : 'P';
    assert.deepEqual((await call(env.origin, 'GET', endpoint(port))).json, {
      accountUid: String(port), name: `${platform}-${port}`, email: `${port}@example.test`,
    });
  }
  assert.equal(new Set(launches.map(({ userDataDir }) => userDataDir)).size, 4);
  assert.deepEqual(probes.map(({ port, cookie }) => [port, cookie]), [
    [7911, 'PHPSESSID=7911_fixture'], [7911, 'PHPSESSID=7911_fixture'], [7912, 'PHPSESSID=7912_fixture'], [7907, 'sid=7907'],
  ]);
  assert.equal((await call(env.origin, 'DELETE', endpoint(7911))).status, 200);
  assert.equal((await call(env.origin, 'GET', endpoint(7911))).json, null);
  assert.equal((await call(env.origin, 'GET', endpoint(7912))).json.name, 'P-7912');
  assert.equal((await call(env.origin, 'POST', endpoint(9999))).status, 404);
});
