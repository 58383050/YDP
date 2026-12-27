import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as turn } from 'node:timers/promises';
import { setupCrawl } from '../../unit/crawl/_crawl-fixture.js';
import { createSimilarityDomain } from '../../../src/server/wiring/similarity.js';
import { createCrawlEngineWiring } from '../../../src/server/wiring/crawl-engine.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createSimilarityRunner } from '../../../src/server/similarity/runner.js';

test('684 empty round never loads artist pair history and waits for the last release', async context => {
  const { db, clock } = setupCrawl(context);
  const stores = createSimilarityStores(db, { clock });
  let reads = 0;
  let pending = true;
  const runner = createSimilarityRunner({
    repository: { ...stores.ports.runner, listCompletedPairFacts() { reads++; return []; } },
    cardsOf: () => [], orderOf: () => [], publish() {}, relatedRoundOf: () => 1,
    roundSettledOf: () => !pending,
  });
  runner.startForSelection([7]);
  await runner.runPending({ artistId: 7 });
  assert.equal(stores.ports.read.getLatestRound(7).status, 'running');
  pending = false;
  await runner.runPending({ artistId: 7 });
  assert.equal(stores.ports.read.getLatestRound(7).status, 'completed');
  assert.equal(reads, 0);
});

test('684 recovered empty artist finishes once while another artist remains queued', async context => {
  const { db, repository, rounds, scheduler, queue, clock } = setupCrawl(context);
  const roundId = rounds.ensureStartupRound().id;
  for (const artistId of [7, 8]) scheduler.ensureTask({ roundId, artistId, scope: 'incremental' });
  const events = [];
  const domain = createSimilarityDomain({ db, clock, crawlRepo: repository,
    waterfallFoundation: { repository: { cardsOf: () => [], admittedPagesOf: () => [] },
      orderProjection: { orderKeys: () => [] } },
    identityRepo: { listSelection: () => [] }, coverProvider: {}, publish: event => events.push(event),
  });
  db.prepare('INSERT INTO similarity_round(artist_id,related_round_id,created_at) VALUES (7,?,?)').run(roundId, clock());
  domain.drive.resume();
  await turn();
  assert.equal(domain.read.getLatestRound(7).status, 'running');
  const { engine } = createCrawlEngineWiring({ db, clock, crawlRepo: repository, crawlRounds: rounds,
    crawlScheduler: scheduler, crawlQueue: queue, accountsOf: () => [], onArtistProgress: domain.drive.onArtistProgress });
  await engine.executeTask(scheduler.claimNext());
  await turn();
  assert.equal(repository.getTask(2).status, 'queued');
  assert.equal(domain.read.getLatestRound(7).status, 'completed');
  domain.drive.onRoundClosed(roundId);
  await turn();
  assert.equal(events.filter(event => event.kind === 'similarity-complete').length, 1);
});
