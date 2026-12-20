import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl } from '../../unit/crawl/_crawl-fixture.js';
import { createEngine } from '../../../src/server/crawl/engine.js';

function makeEngine(crawl, { fetchRecords, accountsOf }) {
  return createEngine({
    repository: crawl.repository,
    rounds: crawl.rounds,
    scheduler: crawl.scheduler,
    gates: crawl.gates,
    admission: crawl.admission,
    fetchRecords,
    authorization: async () => ({ accountUid: 'auth-1', detailAccountUids: null }),
    pixivCapacity: () => 1,
    siteCapacity: () => 1,
    accountsOf,
    pairs: {
      findRecord: () => null,
      cover: async () => ({ ok: true }),
      similarity: async () => ({ ok: true }),
    },
    clock: crawl.clock,
    isImportPending: () => false,
  });
}

test('phase6 upstream: a permanent failure is retried once per later wake and keeps growing', async t => {
  const crawl = setupCrawl(t);
  const round = crawl.rounds.ensureStartupRound();
  const failing = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'full_history' }).task;
  const healthy = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 2, scope: 'full_history' }).task;

  const calls = [];
  const engine = makeEngine(crawl, {
    accountsOf: id => [{ id, platform: id === 1 ? 'Y' : 'D', accountUid: `u${id}`, status: 'active' }],
    fetchRecords: async (_platform, uid) => {
      calls.push(uid);
      if (uid === 'u1') throw Object.assign(new Error('permanent_fixture'), { outcome: 'http_404' });
      return [];
    },
  });

  await engine.runTasks();
  assert.deepEqual(calls, ['u1', 'u2', 'u1']);
  assert.equal(crawl.repository.getTask(healthy.id).status, 'done');
  assert.equal(crawl.repository.getTask(failing.id).status, 'failed_retryable');
  assert.equal(crawl.repository.getTask(failing.id).fail_count, 2);
  assert.equal(crawl.repository.listTaskEvents(failing.id).filter(event => event.kind === 'failure').length, 2);

  await engine.runTasks();
  assert.equal(crawl.repository.getTask(failing.id).fail_count, 3);
  assert.equal(crawl.repository.listTaskEvents(failing.id).filter(event => event.kind === 'failure').length, 3);
  assert.equal(crawl.repository.getTask(healthy.id).status, 'done');
});
