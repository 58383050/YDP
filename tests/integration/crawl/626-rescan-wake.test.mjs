import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl } from '../../unit/crawl/_crawl-fixture.js';
import { createCrawlEngineWiring } from '../../../src/server/wiring/crawl-engine.js';

test('626 startup admits eligible rescans and wakes a selected artist before the incremental drain ends', async context => {
  const { db, repository, rounds, scheduler, queue, clock } = setupCrawl(context, { isSelected: id => id === 2 });
  db.exec('INSERT INTO artist_selection VALUES (2)');
  const roundId = rounds.ensureStartupRound().id;
  for (const artistId of [1, 2]) scheduler.ensureTask({ roundId, artistId, scope: 'incremental' });
  const selected = queue.submit(2).entry;
  const ready = queue.submit(3).entry;
  const hold = Promise.withResolvers();
  const visits = [];
  const app = createCrawlEngineWiring({
    db, crawlRepo: repository, crawlRounds: rounds, crawlScheduler: scheduler, crawlQueue: queue, clock,
    accountsOf: artistId => [{ platform: artistId === 1 ? 'D' : 'Y', accountUid: String(artistId) }],
    async accountRecordsOf(site, uid) {
      visits.push(uid);
      if (site === 'D') await hold.promise;
      return [];
    },
  });
  const running = app.runTasks();
  try {
    await context.waitFor(() => {
      assert.equal(repository.getRescan(selected.id).status, 'done');
      assert.equal(repository.getRescan(ready.id).status, 'done');
      assert.equal(repository.findActiveTaskByArtist(1).status, 'running');
    });
    assert.deepEqual(visits.filter(uid => uid === '2'), ['2', '2']);
    assert.deepEqual(visits.filter(uid => uid === '3'), ['3']);
  } finally {
    hold.resolve();
    await running;
  }
});
