import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createPairExecutor } from '../../../src/server/similarity/executor.js';
import { createSimilarityRunner } from '../../../src/server/similarity/runner.js';
import { createWaterfallOrder } from '../../../src/server/waterfall/order.js';

// RUN-02／GM-320：reordered 必须按「实际可见全流」前后比较，不能只投影轮所属画师。
// 夹具：A(7)=1@100、3@300（合格新页）；B(8)=2@200。A 轮完成使 1、3 成簇，
// 簇按 3 的时间成块 ⇒ 前 A1,B1,A3／后 B1,A1,A3：实际全流重排，owner-only 投影看不到。
function cardOf({ workId, artistId, postedAt, qualifiedNew }) {
  const card = {
    workId,
    artistId,
    pageKey: null,
    resolution: null,
    sources: [{ source: 'P', sourcePid: String(workId), postedAt, status: 'ok' }],
    tags: [],
    relPath: null,
    present: null,
    owned: 0,
  };
  if (qualifiedNew === 1) card.qualifiedNew = 1;
  return card;
}

test('1068 跨画师实际重排：双画师全流前后比较报 reordered=true', async () => {
  const cards = {
    7: [cardOf({ workId: 1, artistId: 7, postedAt: 100 }), cardOf({ workId: 3, artistId: 7, postedAt: 300, qualifiedNew: 1 })],
    8: [cardOf({ workId: 2, artistId: 8, postedAt: 200 })],
  };
  const orderOf = createWaterfallOrder({
    repository: {
      cardsOf: (artistId) => cards[artistId] ?? [],
    },
    prefs: { get: () => null },
    priority: { pick: (dimension, isValid) => ['P', 'Y', 'D'].find((source) => isValid(source)) ?? null, orderFor: () => ['P', 'Y', 'D'] },
    markers: [],
    postedAtOfSource: ({ workId }) => cards[7].concat(cards[8]).find((card) => card.workId === workId)?.sources[0].postedAt ?? null,
    recoveryOf: () => false,
  }).orderKeys;

  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createSimilarityStores(db, { clock: () => 1000 });
  const executor = createPairExecutor({
    repository: repository.ports.executor,
    metricsOfPair: async () => ({}),
    comparePair: () => 'match',
    factsOf: async (pair) => [
      { workId: pair.workId, pageKey: pair.pageKey, cover: Buffer.alloc(8), coverState: 'ready' },
      { workId: pair.peerWorkId, pageKey: pair.peerPageKey, cover: Buffer.alloc(8), coverState: 'ready' },
    ],
  });
  const events = [];
  const runner = createSimilarityRunner({
    repository: repository.ports.runner,
    executor,
    publish: (detail) => events.push(detail),
    cardsOf: (artistId) => cards[artistId] ?? [],
    orderOf,
    visibleArtistIdsOf: () => [7, 8],
    relatedRoundOf: () => null,
    roundSettledOf: () => true,
    warmAdmitted: () => {},
  });
  runner.startForSelection([7]);
  await runner.runPending({ artistId: 7 });
  const complete = events.filter((event) => event.kind === 'similarity-complete');
  assert.equal(complete.length, 1);
  assert.equal(complete[0].reordered, true, 'owner-only 投影看不到跨画师重排');
  assert.equal(repository.view.getLatestRound(7).reordered, true);
});
