import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine } from '../../unit/crawl/_crawl-fixture.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createAuthorization } from '../../../src/server/platform/authorization.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';

function fixture(context, sites) {
  const crawl = setupCrawl(context);
  const pool = createPortPool();
  const requests = [];
  const fetcher = createRecordFetcher({ pool, clients: () => ({
    async fetchProfileAll() {
      requests.push('P');
      return { ok: true, outcome: 'ok', illustIds: [] };
    },
    async fetchPosts() {
      requests.push('Y');
      return { ok: false, outcome: 'timeout' };
    },
  }) });
  const engine = createTestEngine(crawl, {
    accountsOf: () => sites.map(platform => ({ platform, accountUid: '42' })),
    fetchRecords: fetcher.fetchAccountRecords,
  });
  const round = crawl.rounds.ensureStartupRound();
  const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  const failures = () => crawl.db.prepare(`SELECT detail_json FROM crawl_task_event WHERE kind='failure'`)
    .all().map(row => JSON.parse(row.detail_json).source);
  return { engine, pool, requests, failures, read: () => crawl.repository.getTask(task.id) };
}

test('221 未获出口保留待调度任务，资格恢复后仅请求一次', async context => {
  const { engine, pool, requests, read, failures } = fixture(context, ['P']);
  await engine.runTasks();
  assert.equal(engine.hasPortWaiters(), true);
  assert.deepEqual(failures(), []);
  assert.equal(read().fail_count, 0);
  assert.equal(read().status, 'queued');
  assert.deepEqual(requests, []);
  pool.setQualification(7911, {
    listener: true, cookieAccountUid: 'auth-1', cookies: 'session', resourceAccess: true,
    exitHealth: true, isolation: true, nodeIsolation: true, cooldownClear: true,
  });
  await engine.runTasks();
  assert.equal(engine.hasPortWaiters(), false);
  assert.deepEqual(requests, ['P']);
  assert.equal(read().status, 'done');
});

test('221 P 未获出口不掩盖同一任务的 Y 真实超时', async context => {
  const { engine, requests, failures } = fixture(context, ['P', 'Y']);
  await engine.runTasks();
  assert.deepEqual(requests, ['Y', 'Y']);
  assert.deepEqual(failures(), ['Y', 'Y']);
  assert.equal(engine.hasPortWaiters(), false);
});

test('221 定时核验仅在恢复合格出口时通知调度', async context => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const stop = new AbortController();
  context.after(() => stop.abort());
  let qualified = false;
  let wakes = 0;
  const auth = createAuthorization({
    login: { portCredentials: () => ({ accountUid: 'auth-1', cookies: 'session' }) },
    ports: { qualifyPort: async () => ({ qualified }) },
  });
  await auth.prepareStartupPorts(async () => {}, stop.signal, () => { wakes++; });
  context.mock.timers.tick(600000);
  await new Promise(setImmediate);
  assert.equal(wakes, 0);
  qualified = true;
  context.mock.timers.tick(600000);
  await new Promise(setImmediate);
  assert.equal(wakes, 1);
});
