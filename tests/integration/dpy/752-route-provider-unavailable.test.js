import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createHandler } from '../../../src/server/http.js';
import { createDpyRoutes } from '../../../src/server/dpy/routes.js';
import { createDpyFoundation } from '../../../src/server/wiring/dpy.js';
import { listenFree } from '../_listen.js';

// GM-040/045/122：DPY 逐账号历史提供方未就位时，端点必须给出类型化 503，
// 且不留下任何 computation／target／账号结果／marker 行（不写伪事实）。
test('752 组合根未接账号提供方：mark 端点 503，且零落账', async (t) => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const foundation = createDpyFoundation({
    db,
    identityRepo: {
      listSelection: () => [7],
      listAccounts: () => [{ platform: 'P', accountUid: 'u1' }],
    },
    pagesOf: () => [{ workId: 1, pageKey: null, postedAt: 100 }],
    postedAtOf: () => 150,
    accountBoundaryOf: null,
    clock: () => 1000,
  });
  const server = http.createServer(
    createHandler({ routes: createDpyRoutes({ computation: foundation.computation }), staticRoot: null }),
  );
  const port = await listenFree(server);
  t.after(() => server.close());

  const res = await fetch(`http://127.0.0.1:${port}/api/waterfall/dpy/mark`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ anchorWorkId: 1, confirmed: true }),
  });
  const body = await res.json();
  assert.equal(res.status, 503);
  assert.equal(body.error, 'dpy_account_provider_unavailable');

  const count = (table) => db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n;
  assert.equal(count('dpy_computation'), 0);
  assert.equal(count('dpy_target'), 0);
  assert.equal(count('dpy_account_result'), 0);
  assert.equal(count('dpy_marker'), 0);
});
