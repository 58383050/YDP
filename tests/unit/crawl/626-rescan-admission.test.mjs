import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine } from './_crawl-fixture.js';

test('626 unrelated incremental backlog does not block rescan or its retry', async t => {
  const c = setupCrawl(t);
  const roundId = c.rounds.ensureStartupRound().id;
  c.scheduler.ensureTask({ roundId, artistId: 1, scope: 'incremental' });
  let attempts = 0;
  const engine = createTestEngine(c, {
    accountsOf: id => [{ platform: id === 1 ? 'P' : 'D', accountUid: String(id) }],
    async fetchRecords() {
      if (++attempts === 1) throw Error('temporary');
      return [];
    },
  });
  const { entry } = c.queue.submit(2);
  await engine.enqueueRescan();
  assert.equal(c.repository.findActiveTaskByArtist(1).status, 'queued');
  assert.equal(attempts, 2);
  assert.equal(c.repository.getRescan(entry.id).status, 'done');
});
