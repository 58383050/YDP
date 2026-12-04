import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createHandler } from '../../../src/server/http.js';
import { createPlatformRoutes } from '../../../src/server/platform/routes.js';
import { listenFree } from '../_listen.js';

test('841 不提供 Y 源独立登录入口：真实 /api/platform 面无 login 端点', async (t) => {
  const db = {
    prepare: () => ({ get: () => undefined, all: () => [] }),
  };
  const routes = createPlatformRoutes({
    db,
    repo: { listAccounts: () => [] },
    login: {
      hasVerifiedAccount: () => false,
      startLogin: (platform) => {
        if (platform !== 'P' && platform !== 'D') {
          const err = new Error('unsupported_platform');
          err.status = 400;
          throw err;
        }
        return { flowId: 'accepted', platform };
      },
      getFlow: () => undefined,
    },
    connection: null,
  });
  const server = http.createServer(createHandler({ routes, staticRoot: null }));
  const port = await listenFree(server);
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const base = `http://127.0.0.1:${port}`;

  const actual = await fetch(`${base}/api/platform/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ platform: 'Y' }),
  });
  assert.equal(actual.status, 400);
  const p = await fetch(`${base}/api/platform/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ platform: 'P' }),
  });
  assert.equal(p.status, 200);
  assert.deepEqual(routes.filter((r) => /login/i.test(r.path)).map((r) => r.path), [
    '/api/platform/login',
    '/api/platform/login/:flowId/reopen',
    '/api/platform/login/:flowId',
  ]);
});
