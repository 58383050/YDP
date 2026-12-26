import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl } from '../../unit/crawl/_crawl-fixture.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createSimilarityRunner } from '../../../src/server/similarity/runner.js';
import { setImmediate as turn } from 'node:timers/promises';

test('687 selected running rounds lead resume and scoped settlement without filtering', async context => {
  const { db } = setupCrawl(context);
  const { rounds, ports } = createSimilarityStores(db);
  for (const artistId of [4, 3, 2, 1]) rounds.startRound({ artistId, cards: [], relatedRoundId: artistId === 2 ? 8 : 7 });
  db.exec('INSERT INTO artist_selection VALUES (1),(2)');
  const seen = [];
  const runner = createSimilarityRunner({ repository: { ...ports.runner, readRunningRound({ roundId }) { seen.push(roundId); } } });
  runner.resume();
  assert.deepEqual(seen.splice(0), [3, 4, 1, 2]);
  await turn();
  await runner.runPending({ crawlRoundId: 7 });
  assert.deepEqual(seen, [4, 1, 2]);
});
