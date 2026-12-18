import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { listenFree } from '../_listen.js';
import { createHandler } from '../../../src/server/http.js';
import { createCrawlRoutes } from '../../../src/server/crawl/routes.js';

test('221 dashboard history is opt-in', async () => {
  const routes = createCrawlRoutes({ observer: { portsView: ({ eventPorts }) => eventPorts } });
  const route = routes.find(row => row.path === '/api/dashboard/ports');
  assert.deepEqual(await route.handler(), new Set());
  assert.deepEqual(await route.handler({ req: { headers: { 'x-event-ports': '7897' } } }), new Set([7897]));
});

test('221 port dashboard transfers full event history with negotiated compression', async context => {
  const events = Array.from({ length: 3000 }, (_, ts) => ({ ts, outcome: 'ok' }));
  const routes = createCrawlRoutes({ observer: { portsView: () => ({ events }) } });
  const server = createServer(createHandler({ routes }));
  const port = await listenFree(server);
  context.after(() => server.close());
  for (const encoding of ['gzip', 'gzip;q=0']) {
    const result = await fetch('http://127.0.0.1:' + port + '/api/dashboard/ports', { headers: { 'accept-encoding': encoding } });
    assert.equal(result.headers.get('content-encoding'), encoding === 'gzip' ? 'gzip' : null);
    assert.deepEqual((await result.json()).events, events);
  }
});

test('221 concurrent dashboard reads share one snapshot and a later read observes new data', async () => {
  let reads = 0;
  const routes = createCrawlRoutes({ observer: { portsView: () => ({ asOf: ++reads }) } });
  const route = routes.find(row => row.path === '/api/dashboard/ports');
  const views = await Promise.all(Array.from({ length: 16 }, () => route.handler()));
  assert.ok(views.every(view => view.asOf === 1));
  assert.equal((await route.handler()).asOf, 2);
});
