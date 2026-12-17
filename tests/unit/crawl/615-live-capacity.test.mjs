import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as turn } from 'node:timers/promises';
import { setupCrawl, createTestEngine } from './_crawl-fixture.js';
import { createCrawlStartup } from '../../../src/server/crawl/startup.js';
import { createScheduler } from '../../../src/server/crawl/scheduler.js';

test('615 lower tier checks one current selection snapshot per boundary', context => {
  const { repository, rounds, clock } = setupCrawl(context);
  const roundId = rounds.ensureStartupRound().id;
  for (let artistId = 1; artistId <= 100; artistId++) {
    repository.createTask({ roundId, artistId, scope: 'incremental', tier: 3, now: clock() });
  }
  let reads = 0;
  const scheduler = createScheduler({ repository, clock, isSelected: () => assert.fail('per-row query'),
    selectionSnapshot: () => new Set(++reads === 1 ? [] : [99]),
  });
  assert.equal(scheduler.atBoundary({ tier: 3 }, { defer: true }), false);
  assert.equal(scheduler.atBoundary({ tier: 3 }, { defer: true }), true);
  assert.equal(reads, 2);
});

test('615 started requests free admission before their responses arrive', async context => {
  const crawl = setupCrawl(context);
  const roundId = crawl.rounds.ensureStartupRound().id;
  const release = Promise.withResolvers();
  const reached = Promise.withResolvers();
  let active = 0;
  for (let artistId = 1; artistId <= 6; artistId++) {
    crawl.scheduler.ensureTask({ roundId, artistId, scope: 'incremental' });
  }
  const engine = createTestEngine(crawl, {
    accountsOf: id => [{ platform: 'Y', accountUid: String(id) }],
    async fetchRecords(site, uid, auth, { onStart }) {
      onStart();
      if (++active === 6) reached.resolve();
      await release.promise;
      return [];
    },
  });
  const drain = engine.runTasks();
  await reached.promise;
  assert.equal(active, 6);
  release.resolve();
  await drain;
});

test('615 mixed tasks cannot borrow a fast P slot to exceed Y capacity', async context => {
  const crawl = setupCrawl(context);
  const roundId = crawl.rounds.ensureStartupRound().id;
  const hold = Promise.withResolvers();
  const seen = [];
  for (let artistId = 1; artistId <= 12; artistId++) {
    crawl.scheduler.ensureTask({ roundId, artistId, scope: 'incremental' });
  }
  const engine = createTestEngine(crawl, {
    accountsOf: id => (id === 12 ? ['D'] : ['P', 'Y']).map(platform => ({ platform, accountUid: String(id) })),
    async fetchRecords(site) {
      seen.push(site);
      if (site === 'Y') await hold.promise;
      return [];
    },
  });
  const run = engine.runTasks();
  try {
    for (let tick = 0; tick < 25; tick++) await turn();
    assert.ok(seen.includes('D'));
    assert.equal(seen.filter(site => site === 'P').length, 11);
    assert.equal(crawl.repository.countTasksByStatus(['running']).running, 3);
  } finally { hold.resolve(); await run; }
  assert.equal(crawl.repository.countTasksByStatus(['done']).done, 12);
  assert.equal(seen.filter(site => site === 'P').length, 11);
  assert.equal(seen.filter(site => site === 'Y').length, 11);
});

test('616 restore interrupted tasks before enrollment can stall', async context => {
  const crawl = setupCrawl(context);
  const startup = createCrawlStartup({ ...crawl, identityRepo: { listFetchScope: () => [] }, publish() {} });
  const roundId = crawl.rounds.ensureStartupRound().id;
  const { task } = crawl.scheduler.ensureTask({ roundId, artistId: 1, scope: 'incremental' });
  crawl.repository.updateTask(task.id, { status: 'running', progressJson: '{"record":7}' });
  const migration = Promise.withResolvers();
  const registration = startup.register(migration.promise);
  const restored = crawl.repository.getTask(task.id);
  assert.equal(restored.status, 'queued');
  assert.equal(restored.progress_json, '{"record":7}');
  assert.ok(restored.updated_at > task.updated_at);
  migration.resolve(true);
  await registration;
});

test('615 highest tier work boundary does not scan the queue', context => {
  const crawl = setupCrawl(context, { isSelected: () => assert.fail('queue scanned') });
  const roundId = crawl.rounds.ensureStartupRound().id;
  crawl.repository.createTask({ roundId, artistId: 2, scope: 'incremental', tier: 3, now: crawl.clock() });
  assert.equal(crawl.scheduler.atBoundary({ tier: 1 }), false);
});
