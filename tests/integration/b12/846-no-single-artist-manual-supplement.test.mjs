import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createHandler } from '../../../src/server/http.js';
import { createAttributionRoutes } from '../../../src/server/attribution/routes.js';
import { listenFree } from '../_listen.js';

test('846 不提供单画师手动补源按钮：真实审核面无补源端点', async (t) => {
  const routes = createAttributionRoutes({
    review: { listView: () => [], receiveItem: () => ({}) },
    ai: null,
    societies: null,
  });
  const server = http.createServer(createHandler({ routes, staticRoot: null }));
  const port = await listenFree(server);
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const base = `http://127.0.0.1:${port}`;

  const probe = await fetch(`${base}/api/review/supplement?artistId=1`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{}',
  });
  assert.equal(probe.status, 404);
  assert.deepEqual(routes.filter((r) => /supplement|u-supp/i.test(r.path)), []);
});
