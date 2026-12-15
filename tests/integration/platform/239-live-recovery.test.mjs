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

test('239 missing aliases still allow the fixed exit and reject a duplicate IP', async context => {
  const { repository } = setupCrawl(context);
  let reads = 0;
  const observer = createPortObserver({ repository, pool: createPortPool(), candidates: [7911, 7912],
    readNode: async port => port !== 7911 || ++reads === 1 ? null : 'stable',
    probe: async () => ({ ok: true, status: 200, body: '8.8.8.8' }),
    preferNodes: async () => { throw Error('offline'); },
  });
  await observer.observeExits();
  assert.equal(repository.listPortObservations({ port: 7911 })[0].node_ref, null);
  assert.equal(reads, 1);
  assert.equal(repository.listPortObservations({ port: 7912 })[0].detail.conflictWith, 7911);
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

test('239 cache expires from measurement, invalidates on node change and rechecks ownership', async context => {
  const { repository } = setupCrawl(context);
  let now = 1000;
  let alias = null;
  let calls = 0;
  const observer = createPortObserver({ repository, pool: createPortPool(), candidates: [7911, 7912],
    clock: () => now, readNode: async () => alias,
    probe: async (_, { egress }) => {
      calls++;
      return { ok: true, status: 200, body: alias === 'changed' ? '8.8.8.8' : `8.8.8.${egress.port - 7910}` };
    },
  });
  for (const name of [null, 'same']) {
    alias = name;
    for (let index = 0; index < 2; index++) {
      assert.deepEqual((await observer.observeExits()).map(row => row.registered), [true, true]);
      now += 600000;
    }
  }
  assert.equal(calls, 4);
  alias = 'changed';
  assert.equal((await observer.observeExits())[1].conflictWith, 7911);
  assert.equal(calls, 6);
  now += 3600000;
  await observer.observeExits(7911);
  assert.equal(calls, 7);
});

test('239 warm preference still measures site latency without repeating the exit echo', async () => {
  const group = { type: 'Selector', all: ['active', 'other'], now: 'active' };
  const controller = { groups: async () => new Map([[7912, group]]) };
  const prefer = createPixivPreference('https://example.org', {
    runtimeOf: async () => ({ controller }), runKernel: async () => [],
  });
  const requests = [];
  const probe = async url => {
    requests.push(url);
    return { ok: true, status: 200, body: '8.8.8.8', headers: {} };
  };
  for (let index = 0; index < 2; index++) {
    const plan = await prefer({ reservedIp: '1.1.1.1', echoUrl: 'echo', probe, verify: async () => true });
    assert.equal(plan.get(7912).ip, '8.8.8.8');
  }
  assert.deepEqual(requests, ['https://example.org/favicon.ico', 'echo', 'https://example.org/favicon.ico']);
});

test('239 a failed forced check invalidates the warm port', async context => {
  const { repository } = setupCrawl(context);
  let calls = 0;
  const observer = createPortObserver({ repository, pool: createPortPool(), candidates: [7911],
    probe: async () => ++calls === 1 ? { ok: true, status: 200, body: '8.8.8.8' } : { ok: false, errorKind: 'timeout' },
  });
  assert.equal((await observer.observeExits())[0].registered, true);
  assert.equal((await observer.observeExits(7911))[0].registered, false);
  assert.equal((await observer.observeExits())[0].registered, false);
  assert.equal(calls, 3);
});

test('239 empty controller plan uses actual anonymous exits and rejects collisions', async context => {
  const { repository } = setupCrawl(context);
  const observer = createPortObserver({ repository, pool: createPortPool(), candidates: [7911, 7912, 7913],
    preferNodes: async () => new Map(),
    probe: async (_, { egress }) => ({ ok: true, status: 200, body: egress.port === 7911 ? '8.8.8.8' : '1.1.1.1' }),
  });
  const results = await observer.observeExits();
  assert.deepEqual(results.map(row => row.registered), [true, true, false]);
  assert.equal(results[2].conflictWith, 7912);
});
