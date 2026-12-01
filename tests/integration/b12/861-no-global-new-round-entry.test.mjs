import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createHandler } from '../../../src/server/http.js';
import { createCrawlRoutes } from '../../../src/server/crawl/routes.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createRescanQueue } from '../../../src/server/crawl/queue.js';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { listenFree } from '../_listen.js';

test('861 不提供重复的“新一轮查新”入口，历史全量重扫仍可用', async (t) => {
  const dir = '/tmp/r275-b12-861';
  const db = openDatabase(`${dir}.db`);
  migrate(db);
  t.after(() => {
    db.close();
    try {
      const fs = require('node:fs');
      fs.rmSync(`${dir}.db`, { force: true });
    } catch { /* absent */ }
  });
  const repository = createCrawlRepository(db);
  const queue = createRescanQueue({ repository, clock: () => 1700000000001 });
  const routes = createCrawlRoutes({ queue, isManaged: () => true });
  const server = http.createServer(createHandler({ routes, staticRoot: null }));
  const port = await listenFree(server);
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const base = `http://127.0.0.1:${port}`;

  const forbidden = await fetch(`${base}/api/crawl/new-round`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{}',
  });
  assert.equal(forbidden.status, 404);
  assert.deepEqual(routes.filter((route) => /new[-_]?round|recompute/i.test(route.path)), []);
  assert.equal(routes.some((route) => route.path === '/api/crawl/rescan' && route.method === 'POST'), true);
});
