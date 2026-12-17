import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl } from '../../unit/crawl/_crawl-fixture.js';
import { createCrawlEngineWiring } from '../../../src/server/wiring/crawl-engine.js';

test('632 incremental drain does not retry failed rescan attempts a second time', async context => {
  const { db, repository, rounds, scheduler, queue, clock } = setupCrawl(context);
  const roundId = rounds.ensureStartupRound().id;
  scheduler.ensureTask({ roundId, artistId: 1, scope: 'incremental' });
  const entry = queue.submit(1).entry;
  let calls = 0;
  const app = createCrawlEngineWiring({
    db, crawlRepo: repository, crawlRounds: rounds, crawlScheduler: scheduler, crawlQueue: queue, clock,
    accountsOf: () => [{ platform: 'Y', accountUid: '1' }],
    async accountRecordsOf() {
      if (++calls > 1) throw Error('temporary');
      return [];
    },
  });
  await app.runTasks();
  assert.equal(repository.getRescan(entry.id).status, 'queued');
  assert.equal(calls, 3);
});
