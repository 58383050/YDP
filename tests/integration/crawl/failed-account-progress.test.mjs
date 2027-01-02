import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine } from '../../unit/crawl/_crawl-fixture.js';

test('626 a submission in the same turn as an empty sweep is not lost', async t => {
  const crawl = setupCrawl(t);
  const visits = [];
  const engine = createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'SKEB', accountUid: 'tail' }],
    async fetchRecords(site, uid) {
      visits.push([site, uid]);
      return [];
    },
  });
  const idle = engine.enqueueRescan();
  const { entry } = crawl.queue.submit(73);
  await Promise.all([idle, engine.enqueueRescan()]);
  assert.deepEqual(visits, [['SKEB', 'tail']]);
  assert.equal(crawl.repository.getRescan(entry.id).status, 'done');
});

test('615 a new account behind exhausted retries can run without retrying a failed account on the same site', async t => {
  const crawl = setupCrawl(t);
  const { repository, rounds, scheduler } = crawl;
  const roundId = rounds.ensureStartupRound().id;
  const visits = [];
  let added = false;
  const engine = createTestEngine(crawl, {
    maxAutoRetries: 1,
    accountsOf(id) {
      const accounts = [{ platform: 'SKEB', accountUid: String(id) }];
      if (added && id === 73) accounts.push({ platform: 'SKEB', accountUid: 'new' });
      return accounts;
    },
    async fetchRecords(site, uid) {
      visits.push(uid);
      if (uid !== 'new') throw Object.assign(Error('offline'), { outcome: 'timeout' });
      return [];
    },
  });
  let last;
  for (let artistId = 1; artistId <= 73; artistId++) {
    last = scheduler.ensureTask({ roundId, artistId, scope: 'full_history' }).task;
  }
  await engine.runTasks();
  assert.equal(visits.length, 73);
  const failed = repository.getTask(last.id);
  assert.equal(failed.status, 'failed_retryable');
  added = true;
  visits.length = 0;
  await engine.runTasks();
  await engine.runTasks();
  assert.deepEqual(visits, ['new']);
  const current = repository.getTask(last.id);
  assert.equal(current.fail_count, failed.fail_count);
  assert.equal(current.updated_at, failed.updated_at);
  assert.equal(current.status, 'failed_retryable');
});

test('626 a failed rescan resumes the same round and skips already completed sites', async t => {
  const crawl = setupCrawl(t);
  const { queue, repository } = crawl;
  const attempts = [];
  let restored = false;
  const engine = createTestEngine(crawl, {
    accountsOf: () => ['WEIBO', 'SKEB'].map(platform => ({ platform, accountUid: '42' })),
    async fetchRecords(site) {
      attempts.push(site);
      if (site === 'WEIBO' && !restored) throw Object.assign(Error('offline'), { outcome: 'timeout' });
      return [];
    },
  });
  const { entry } = queue.submit(1);
  await engine.enqueueRescan();
  const [failed] = repository.listTasksByStatus(['failed_retryable']);
  assert.equal(repository.getRescan(entry.id).status, 'queued');
  restored = true;
  await engine.enqueueRescan();
  assert.equal(repository.getTask(failed.id).status, 'done');
  assert.equal(repository.getRescan(entry.id).status, 'done');
  assert.equal(attempts.filter(site => site === 'SKEB').length, 1);
  assert.equal(repository.listAllTasks().length, 1);
});
