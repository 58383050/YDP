import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine } from './_crawl-fixture.js';

test('626 rescan waits for incremental work before entering site queues', async t => {
  const c = setupCrawl(t);
  const roundId = c.rounds.ensureStartupRound().id;
  c.scheduler.ensureTask({ roundId, artistId: 1, scope: 'incremental' });
  const engine = createTestEngine(c, {
    accountsOf: id => [{ platform: id === 1 ? 'P' : 'D', accountUid: String(id) }],
    fetchRecords: async () => [],
  });
  const { entry } = c.queue.submit(2);
  await engine.enqueueRescan();
  assert.equal(c.repository.getRescan(entry.id).status, 'queued');
  await engine.runTasks();
  await engine.enqueueRescan();
  assert.equal(c.repository.getRescan(entry.id).status, 'done');
});
