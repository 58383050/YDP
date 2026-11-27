import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createPairExecutor } from '../../../src/server/similarity/executor.js';
import { createSimilarityRunner } from '../../../src/server/similarity/runner.js';
import { createWaterfallOrder } from '../../../src/server/waterfall/order.js';

// RUN-02／GM-320（二审 r2 F4）：完成判定的「后」投影只允许把本轮画师的簇换成最终簇，
// 其他画师必须保留其当前生效簇。否则同一簇块的成员会被全流投影重复展开，顺序长度变化被误报成重排。
function cardOf(workId, artistId, postedAt) {
  return {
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
}

function orderOfCards(cards) {
  return createWaterfallOrder({
    repository: {
      cardsOf: (artistId) => cards.filter((card) => card.artistId === artistId),
    },
    prefs: { get: () => null },
    priority: { pick: (dimension, isValid) => ['P', 'Y', 'D'].find((source) => isValid(source)) ?? null, orderFor: () => ['P', 'Y', 'D'] },
    markers: [],
    postedAtOfSource: ({ workId }) => cards.find((card) => card.workId === workId)?.sources[0].postedAt ?? null,
    recoveryOf: () => false,
  }).orderKeys;
}

function setup(cards) {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createSimilarityStores(db, { clock: () => 1000 });
  return { db, repository };
}

function runnerOf({ repository, cards, scope, publish }) {
  const executor = createPairExecutor({
    repository: repository.ports.executor,
    metricsOfPair: async () => ({}),
    comparePair: () => 'match',
    factsOf: async (pair) => [
      { workId: pair.workId, pageKey: pair.pageKey, cover: Buffer.alloc(8), coverState: 'ready' },
      { workId: pair.peerWorkId, pageKey: pair.peerPageKey, cover: Buffer.alloc(8), coverState: 'ready' },
    ],
  });
  return createSimilarityRunner({
    repository: repository.ports.runner,
    executor,
    publish,
    cardsOf: (artistId) => cards.filter((card) => card.artistId === artistId),
    orderOf: orderOfCards(cards),
    visibleArtistIdsOf: () => scope,
    relatedRoundOf: () => null,
    roundSettledOf: () => true,
    warmAdmitted: () => {},
  });
}

// 静态反例：B1 在 A1 之前；A1/A3 成簇后块仍落在全流末尾，真实前后全流都是 [B1, A1, A3]。
test('1068 跨画师无换序不得误报：其他画师无簇时后投影不得重复本轮簇', async () => {
  const cards = [
    cardOf(1, 7, 100),
    cardOf(3, 7, 300),
    cardOf(2, 8, 50),
  ];
  const { repository } = setup(cards);
  const events = [];
  const runner = runnerOf({ repository, cards, scope: [7, 8], publish: (detail) => events.push(detail) });
  runner.startForSelection([7]);
  await runner.runPending({ artistId: 7 });
  const complete = events.filter((event) => event.kind === 'similarity-complete');
  assert.equal(complete.length, 1);
  assert.equal(complete[0].reordered, false, '全流前后都是 [B1, A1, A3]，不得报重排');
  assert.equal(repository.view.getLatestRound(7).reordered, false);
  const clustersOf = (artistId) => repository.view.getLatestRound(artistId)?.clusters ?? [];
  const order = orderOfCards(cards)({ artistIds: [7, 8], clustersOf });
  assert.deepEqual(order.map((entry) => entry.card.workId), [2, 1, 3], '真实全流 = [B1, A1, A3]，无换序');
});

// 其他画师已有生效簇：后投影必须保留它，不得被本轮簇替换。
test('1068 其他画师已有簇仍保留：无换序且对方簇不被本轮投影覆盖', async () => {
  const cards = [
    cardOf(1, 7, 100),
    cardOf(3, 7, 300),
    cardOf(2, 8, 50),
    cardOf(4, 8, 400),
  ];
  const { repository } = setup(cards);
  const other = repository.rounds.startRound({ artistId: 8, cards: cards.filter((card) => card.artistId === 8) });
  repository.commit.completeRound({
    roundId: other.roundId,
    build: () => [{
      artistId: 8,
      anchor: { workId: 2, pageKey: null },
      members: [{ workId: 2, pageKey: null, qualifiedNew: 0 }, { workId: 4, pageKey: null, qualifiedNew: 0 }],
    }],
    decide: () => false,
  });
  const events = [];
  const runner = runnerOf({ repository, cards, scope: [7, 8], publish: (detail) => events.push(detail) });
  runner.startForSelection([7]);
  await runner.runPending({ artistId: 7 });
  const complete = events.filter((event) => event.kind === 'similarity-complete');
  assert.equal(complete.length, 1);
  assert.equal(complete[0].reordered, false, 'B 簇块锚定在首位，A 簇块落在末尾：全流不变');
  const otherClusters = repository.view.getLatestRound(8).clusters;
  assert.deepEqual(otherClusters.map((cluster) => cluster.members.map((member) => member.workId)), [[2, 4]]);
});
