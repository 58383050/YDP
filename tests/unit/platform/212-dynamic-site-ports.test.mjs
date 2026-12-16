import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createSitePorts } from '../../../src/server/platform/site-ports.js';
import { createPlatformRoutes } from '../../../src/server/platform/routes.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createTaskDrain } from '../../../src/server/crawl/task-drain.js';

function fixture(context, overrides = {}) {
  const db = openDatabase(':memory:');
  migrate(db);
  context.after(() => db.close());
  const bound = new Set();
  const events = [];
  const options = { db, unbind: port => bound.delete(port), credentials: port => bound.has(port) && { accountUid: 'a', cookies: 'cookie' },
    wake: () => events.push('wake'), qualify: port => events.push(port), pool: createPortPool(),
    launch: async ({ source, port, ready }) => { events.push([source, port]); ready('8.8.8.8'); }, ...overrides };
  const ports = createSitePorts(options);
  const routes = createPlatformRoutes({ sitePorts: ports });
  const call = (method, source, port) => routes.find(route => route.method === method &&
    route.path === '/api/platform/site-ports').handler({ body: { source, port } });
  return { ports, options, call, bound, events };
}

test('239 a failed dynamic listener is retried and removal cancels its next attempt', async context => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  let attempts = 0;
  const { ports, call } = fixture(context, { launch: async ({ ready }) => {
    if (++attempts === 1) throw Error('kernel_stopped');
    ready('8.8.8.8');
  } });
  await call('POST', 'BLUESKY', 18004);
  await Promise.resolve();
  assert.equal(ports.status(18004), 'failed');
  context.mock.timers.tick(60000);
  await Promise.resolve();
  assert.equal(ports.status(18004), 'ready');
  await call('DELETE', 'BLUESKY', 18004);
  context.mock.timers.tick(60000);
  assert.equal(attempts, 2);
});

test('212 physical capacity spans sites and independent lanes still progress', async context => {
  const { ports, call } = fixture(context);
  const gate = Promise.withResolvers();
  const active = [];
  const jobs = ['G', 'R34', 'TWITTER', 'BLUESKY'].map(source => ports.run(source, async route => {
    active.push(route.port);
    await gate.promise;
  }));
  try {
    assert.deepEqual(active, [7897, 7897, 7897]);
    await call('POST', 'Y', 18003);
    const take = () => ports.run('Y', route => route.port);
    assert.deepEqual(new Set([await take(), await take()]), new Set([8377, 18003]));
  } finally {
    gate.resolve();
    await Promise.all(jobs);
  }
  assert.equal(active.length, 4);
});

test('212/262 defaults are independent by source, API persists removal and rejects collisions', async context => {
  const { ports, options, call } = fixture(context);
  assert.deepEqual(ports.list('P'), [7911,7912,7913,7914,7915,7916,7917,7918]);
  assert.deepEqual(ports.list('Y'), [8377]);
  assert.deepEqual(ports.list('D'), [7907]);
  assert.deepEqual(ports.list('TWITTER'), [7897]);
  await call('DELETE', 'TWITTER', 7897);
  await call('POST', 'TWITTER', 18001);
  assert.throws(() => call('POST', 'Y', 18001), /conflict|occupied/);
  assert.throws(() => call('POST', 'Y', 65536), /invalid/);
  const restored = createSitePorts(options);
  assert.deepEqual(restored.list('TWITTER'), [18001]);
  assert.deepEqual(restored.list('BLUESKY'), [7897]);
  await call('DELETE', 'TWITTER', 18001);
  assert.deepEqual(createSitePorts(options).list('TWITTER'), []);
});

test('1098/135 D waits for binding, dispatches on two ports and shrinks after deletion', async context => {
  const { ports, call, bound, events } = fixture(context);
  bound.add(7907);
  await call('POST', 'D', 18002);
  assert.equal(ports.capacity('D'), 1);
  bound.add(18002);
  await ports.changed(18002);
  assert.equal(ports.capacity('D'), 2);
  assert.ok(events.includes('wake'));
  const used = [];
  const gate = Promise.withResolvers();
  const records = createRecordFetcher({ sitePorts: ports, clients: () => ({ async fetchPosts({ egress }) {
    used.push(egress.port);
    await gate.promise;
    return { ok: true, works: [] };
  } }) });
  const jobs = ['one', 'two'].map(tag => records.fetchAccountRecords('D', tag));
  await new Promise(setImmediate);
  assert.deepEqual(used.sort(), [18002, 7907]);
  gate.resolve();
  await Promise.all(jobs);
  await call('DELETE', 'D', 18002);
  assert.equal(bound.has(18002), false);
  assert.equal(ports.capacity('D'), 1);
});

test('615 adding a port wakes a saturated drain without waiting for an active artist', async context => {
  const { ports, call } = fixture(context, { wake: () => run() });
  const queued = [1,2,3,4].map(id => ({ id, artist_id: id, tier: 1, scope: 'full_history' }));
  const started = [];
  const release = Promise.withResolvers();
  const run = createTaskDrain({
    siteCapacity: ports.capacity, waitingForPort: new Set(), publishing: { promoteSettledArtists() {} },
    repository: { listTasksByStatus: () => [] }, accountsOf: () => [{ platform: 'Y' }], isImportPending: () => false,
    scheduler: { claimNext(eligible) { return queued.length && eligible(queued[0], 1) ? queued.shift() : null; } },
    async executeTask(task) { started.push(task.id); await release.promise; },
  });
  const drain = run();
  for (let index = 0; index < 6; index++) await new Promise(setImmediate);
  assert.deepEqual(started, [1,2,3]);
  call('POST', 'Y', 18200);
  await new Promise(setImmediate);
  assert.deepEqual(started, [1,2,3,4]);
  release.resolve();
  await drain;
});

test('212 direct routes are never probed as a numeric proxy during node selection', context => {
  const probes = [];
  const { call } = fixture(context, { launch: async options => { probes.push(...options.reserved()); } });
  call('POST', 'WEIBO', 18088);
  assert.ok(probes.includes(7897));
  assert.ok(!probes.includes(0));
});

test('239 deletion cancels selection and stale verification cannot admit the reassigned port', context => {
  const attempts = [];
  const { call, ports } = fixture(context, { launch: async options => { attempts.push(options); } });
  call('POST', 'D', 18111);
  call('DELETE', 'D', 18111);
  call('POST', 'Y', 18111);
  assert.equal(attempts[0].signal.aborted, true);
  assert.equal(attempts[0].ready('8.8.8.8'), false);
  assert.equal(ports.capacity('Y'), 1);
  assert.equal(attempts[1].ready('8.8.4.4'), true);
  assert.equal(ports.capacity('Y'), 2);
});

test('1083 dynamic P is qualified after binding and revoked on removal', context => {
  const pool = createPortPool({ candidates: () => ports.pixiv() });
  const { ports, call, bound } = fixture(context, { pool, qualify(port) {
    pool.setQualification(port, { listener: true, cookieAccountUid: bound.has(port) ? 'a' : null,
      cookies: 'bound', resourceAccess: true, exitHealth: true, isolation: true });
  } });
  call('POST', 'P', 18066);
  assert.deepEqual(pool.detailPorts(), []);
  bound.add(18066);
  ports.changed(18066);
  assert.deepEqual(pool.detailPorts(), [{ port: 18066, cookies: 'bound' }]);
  call('DELETE', 'P', 18066);
  assert.deepEqual(pool.detailPorts(), []);
  assert.equal(pool.hasQualifiedPort('a'), false);
});
