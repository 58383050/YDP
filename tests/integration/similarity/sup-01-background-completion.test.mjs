import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl } from '../../unit/crawl/_crawl-fixture.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createIdentityRoutes } from '../../../src/server/identity/routes.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createSimilarityRunner } from '../../../src/server/similarity/runner.js';

test('SUP-01 persisted deselection publishes a refresh while an existing similarity round completes', async (t) => {
  const { db, clock } = setupCrawl(t);
  db.prepare('INSERT INTO artist (id) VALUES (1)').run();
  const identity = createIdentityRepository(db);
  const events = [];
  const selection = createIdentityRoutes({ repo: identity, publish: (event) => events.push(event) })
    .find(({ path }) => path === '/api/artists/:id/selection');
  const select = (selected) => selection.handler({ params: { id: '1' }, body: { selected } });
  select(true);
  let settled = false;
  const stores = createSimilarityStores(db, { clock });
  const runner = createSimilarityRunner({
    repository: stores.ports.runner,
    publish: (event) => events.push(event),
    cardsOf: () => [],
    orderOf: () => [],
    visibleArtistIdsOf: identity.listSelection,
    relatedRoundOf: () => 17,
    roundSettledOf: () => settled,
  });
  const roundId = runner.startForSelection(identity.listSelection())[1];
  await runner.runPending({ crawlRoundId: 17 });
  assert.equal(stores.ports.read.getLatestRound(1).status, 'running');
  select(false);
  assert.deepEqual(identity.listSelection(), []);
  assert.equal(events.at(-1).kind, 'identity');
  settled = true;
  await runner.runPending({ crawlRoundId: 17 });
  assert.equal(stores.ports.read.getLatestRound(1).status, 'completed');
  assert.deepEqual(events.at(-1), { kind: 'similarity-complete', artistId: 1, roundId, reordered: false });
});
