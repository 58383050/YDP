import test from 'node:test';
import assert from 'node:assert/strict';
import { createAuthorization } from '../../../src/server/platform/authorization.js';
import { createPixivPreference } from '../../../src/server/platform/pixiv-node-probe.js';
import { createPortObserver } from '../../../src/server/crawl/port-observer.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { setupCrawl } from '../../unit/crawl/_crawl-fixture.js';
import { clashController } from '../../../src/server/platform/clash-node.js';
import { createServer } from 'node:http';

test('239 transient controller GET failure recovers without repeating a PUT', async context => {
  const methods = [];
  const server = createServer((request, response) => {
    methods.push(request.method);
    if (methods.length === 1 || request.method === 'PUT') response.writeHead(503).end();
    else response.end(JSON.stringify({ proxies: { 'PX-7912': { now: 'active' } } }));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  context.after(() => server.close());
  const controller = clashController(new URL('http://127.0.0.1:' + server.address().port));
  assert.equal((await controller.groups()).get(7912).now, 'active');
  await assert.rejects(controller.select(7912, 'other'));
  assert.deepEqual(methods, ['GET', 'GET', 'PUT']);
});

test('239 fixed port missing first node needs stable reads around the echo', async context => {
  const { repository } = setupCrawl(context);
  let reads = 0;
  const observer = createPortObserver({ repository, pool: createPortPool(), candidates: [7911, 7912],
    readNode: async port => port !== 7911 || ++reads === 1 ? null : 'stable',
    probe: async () => ({ ok: true, status: 200, body: '8.8.8.8' }),
    preferNodes: async () => { throw Error('offline'); },
  });
  await observer.observeExits();
  assert.equal(repository.listPortObservations({ port: 7911 })[0].node_ref, 'stable');
  assert.equal(reads, 3);
  assert.equal(repository.listPortObservations({ port: 7912 })[0].detail.error, 'network controller_unavailable');
});

test('239 controller scan failure can only recover a stable current node and distinct exit', async context => {
  const { repository } = setupCrawl(context);
  let changed = 0;
  const observer = createPortObserver({ repository, pool: createPortPool(), candidates: [7911, 7912, 7913, 7914],
    readNode: async port => port === 7913 ? `changed-${++changed}` : `node-${port}`,
    probe: async (url, { egress }) => ({ ok: true, status: 200, body: egress.port === 7912 ? '8.8.4.4' : '8.8.8.8' }),
    preferNodes: async () => { throw Error('offline'); },
  });
  const results = await observer.observeExits();
  assert.deepEqual(results.map(row => row.registered), [true, true, false, false]);
  assert.equal(results[3].conflictWith, 7911);
});

test('239 retry transient runtime read before discarding every selector', async () => {
  let reads = 0;
  const group = { type: 'Selector', all: ['a', 'b'], now: 'a' };
  const controller = { groups: async () => new Map([[7912, group]]) };
  const prefer = createPixivPreference('https://example.org', {
    runtimeOf: async () => {
      if (++reads === 1) throw Error('busy');
      return { controller };
    },
    runKernel: async () => [],
  });
  const plan = await prefer({ reservedIp: '1.1.1.1', echoUrl: 'echo', verify: async () => true,
    probe: async () => ({ ok: true, status: 200, body: '8.8.8.8', headers: {} }) });
  assert.equal(plan.get(7912)?.ip, '8.8.8.8');
});

test('239 empty pool rechecks early then resumes normal cadence', async context => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const stop = new AbortController();
  context.after(() => stop.abort());
  let rounds = 0;
  let wakes = 0;
  const auth = createAuthorization({
    login: { portCredentials: () => ({ accountUid: 'a', cookies: 'c' }) },
    ports: { qualifyPort: async () => ({ qualified: rounds > 1 }) },
  });
  await auth.prepareStartupPorts(async () => { rounds++; }, stop.signal, () => { wakes++; });
  context.mock.timers.tick(60000);
  await new Promise(setImmediate);
  assert.equal(wakes, 1);
  context.mock.timers.tick(60000);
  assert.equal(rounds, 2);
});
