import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createPlatformRoutes } from '../../../src/server/platform/routes.js';
import { createPortObserver } from '../../../src/server/crawl/port-observer.js';
import { createCacheGovernor } from '../../../src/server/platform/cache-governor.js';
import { createDashboardServices } from '../../../src/server/crawl/dashboard-services.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';
import { REQUEST_KIND } from '../../../src/web/dashboard/labels.js';
import { FULL, ajax, fakeClock, fillAjaxSlots } from '../platform/port-pool-helpers.js';
import { setupCrawl } from './_crawl-fixture.js';

test('215 port waiters follow real grants and timings exclude pending observations', async t => {
  const { repository } = setupCrawl(t);
  const clock = fakeClock();
  const pool = createPortPool({ now: clock.now });
  let now = 100;
  const observer = createPortObserver({ repository, pool, clock: () => now, candidates: [7911, 7912] });
  pool.setQualification(7911, FULL);
  const slots = await fillAjaxSlots(pool, clock);
  const pending = pool.acquire(ajax(), { onlyPort: 7911 });
  const recorder = observer.taskRecorder(ajax());
  for (const duration of [20, 40]) {
    const token = recorder.attempt(7911);
    now += duration;
    recorder.done(token, { status: 200 });
  }
  recorder.attempt(7911);
  const snapshot = () => observer.portsView({ eventPorts: new Set() }).pixiv;
  assert.deepEqual(snapshot().map(v => v.queued), [1, 0]);
  assert.deepEqual(snapshot()[0].latency, { averageMs: 30, maxMs: 40 });
  assert.equal(snapshot()[1].latency, null);
  clock.advance(1600);
  for (const slot of slots) slot.release();
  (await pending.wait).release();
  assert.equal(snapshot()[0].queued, 0);
});

test('134 overview counts managed artists and actual task outcomes', t => {
  const { db, repository, clock } = setupCrawl(t, { clock: () => 1234 });
  const identity = createIdentityRepository(db);
  identity.addFetchScope(1);
  const round = repository.createRound({ batchId: 'test', kind: 'incremental', startedAt: 1 });
  for (const [artistId, status] of ['queued', 'running', 'done', 'failed_terminal', 'failed_retryable'].entries()) {
    const task = repository.createTask({ roundId: round.id, artistId, tier: 1, scope: 'incremental', now: 1 });
    repository.updateTask(task.id, { status });
  }
  const overview = createDashboardServices({ db, repository, identity, clock })
    .find(r => r.path === '/api/dashboard/overview').handler();
  assert.deepEqual(overview, { managed: 1, tasks: 5, running: 1, queued: 1, done: 1, failed: 2, yielding: 0, asOf: clock() });
});

test('263 cache stats share an asynchronous scan and include writes without synchronous directory reads', async t => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dash-cache-'));
  t.after(() => fs.rmSync(dataDir, { recursive: true }));
  const governor = createCacheGovernor({ dataDir });
  const dir = path.join(dataDir, 'cache', 'responses');
  fs.writeFileSync(path.join(dir, 'broken.json'), '{');
  governor.writeResponse('p', 'a', {});
  const readdir = t.mock.method(fs.promises, 'readdir');
  t.mock.method(fs, 'readdirSync', () => assert.fail('sync scan'));
  const [snapshot, shared] = await Promise.all([governor.stats(), governor.stats()]);
  assert.deepEqual(snapshot, { entries: 1, unreadable: 1 });
  assert.deepEqual(shared, snapshot);
  governor.writeResponse('p', 'broken', {});
  assert.deepEqual(await governor.stats(), { entries: 2, unreadable: 0 });
  assert.equal(readdir.mock.callCount(), 1);
});

test('1098 dashboard reads all port accounts with one account-list query', async () => {
  let reads = 0;
  const routes = createPlatformRoutes({
    repo: { listAccounts: () => { reads++; return []; } },
    login: { readPortAccount: port => ({ accountUid: String(port), bound: true }), hasVerifiedAccount: () => true },
  });
  const route = routes.find(r => r.path === '/api/platform/port-accounts');
  const data = await route.handler({ res: { setHeader() {} } });
  assert.equal(data['P:7911'].savedLoginState, 'valid');
  assert.equal(data['P:7912'].accountUid, '7912');
  assert.equal(reads, 1);
});

test('218 SSE bursts coalesce, read once after a pending request and stop on disposal', async t => {
  const { createDashboardRefresh } = await import('../../../src/web/dashboard/refresh.js');
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const pending = Promise.withResolvers();
  let calls = 0;
  const refresh = createDashboardRefresh(() => { calls++; return pending.promise; }, () => true);
  const first = refresh.now();
  for (let i = 0; i < 20; i++) refresh.changed();
  t.mock.timers.tick(5000);
  assert.equal(calls, 1);
  pending.resolve();
  await first;
  refresh.changed();
  t.mock.timers.tick(5000);
  assert.equal(calls, 2);
  refresh.changed();
  refresh.stop();
  t.mock.timers.tick(5000);
  assert.equal(calls, 2);
});

test('263 cover status counts queued work without probing or fetching', () => {
  const generator = createCoverGenerator({ cache: { has: () => false }, isImportPending: () => true });
  generator.schedule({ visible: [{ workId: 1 }], rest: [{ workId: 2 }] });
  assert.deepEqual(generator.queueStats(), { queued: 2, running: 0, retrying: 0 });
});

test('215 request labels name the user-visible work', () => {
  assert.equal(REQUEST_KIND.ajax, '目录/详情');
  assert.equal(REQUEST_KIND.image, '封面/图片');
});
