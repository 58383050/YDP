import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createPairExecutor } from '../../../src/server/similarity/executor.js';
import { createSimilarityRunner } from '../../../src/server/similarity/runner.js';
import { createWaterfallOrder } from '../../../src/server/waterfall/order.js';
import { createWaterfallView } from '../../../src/server/waterfall/view.js';
import { WATERFALL_STRICT } from '../../../src/server/platform/ui-pref-catalog.js';

// GM-320：完成事件里的 reordered 只回答「可见序是否变化」。
// 严格模式（waterfall_strict）下被下载谓词隐藏的作品参与成簇，不得把隐藏序的变化报成重排。
function cardOf({ workId, postedAt, owned }) {
  return {
    workId,
    artistId: 7,
    pageKey: null,
    resolution: null,
    sources: [{ source: 'P', sourcePid: String(workId), postedAt, status: 'ok' }],
    tags: [],
    relPath: null,
    present: owned === 1 ? 1 : null,
    owned,
  };
}

function waterfallOrderOf(cards) {
  return createWaterfallOrder({
    repository: { cardsOf: (artistId) => (artistId === 7 ? cards : []) },
    prefs: { get: (key) => (key === WATERFALL_STRICT ? 'strict' : null) },
    priority: {
      pick: (dimension, isValid) => ['P', 'Y', 'D'].find((source) => isValid(source)) ?? null,
      orderFor: () => ['P', 'Y', 'D'],
    },
    markers: [],
    postedAtOfSource: () => null,
    recoveryOf: () => false,
  });
}

async function runStrictRound({ cards, matching }) {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createSimilarityStores(db, { clock: () => 1000 });
  const executor = createPairExecutor({
    repository: repository.ports.executor,
    metricsOfPair: async (a, b) => [a[0], b[0]].sort((x, y) => x - y),
    comparePair: ([left, right]) => (left === matching[0] && right === matching[1] ? 'match' : 'no_match'),
    factsOf: async (pair) => [
      { workId: pair.workId, pageKey: pair.pageKey, cover: Buffer.from([pair.workId]), coverState: 'ready' },
      {
        workId: pair.peerWorkId,
        pageKey: pair.peerPageKey,
        cover: Buffer.from([pair.peerWorkId]),
        coverState: 'ready',
      },
    ],
  });
  const events = [];
  const runner = createSimilarityRunner({
    repository: repository.ports.runner,
    executor,
    publish: (detail) => events.push(detail),
    cardsOf: () => cards,
    orderOf: waterfallOrderOf(cards).orderKeys,
    relatedRoundOf: () => null,
    roundSettledOf: () => true,
    warmAdmitted: () => {},
  });
  runner.startForSelection([7]);
  await runner.runPending({ artistId: 7 });
  return { repository, events };
}

test('689 严格模式：隐藏作品参与成簇但可见序不变 → reordered=false', async () => {
  const cards = [
    cardOf({ workId: 1, postedAt: 100, owned: 1 }),
    cardOf({ workId: 2, postedAt: 200, owned: 0 }),
    cardOf({ workId: 3, postedAt: 300, owned: 0 }),
    cardOf({ workId: 4, postedAt: 400, owned: 0 }),
  ];
  const { repository, events } = await runStrictRound({ cards, matching: [1, 4] });
  const complete = events.filter((event) => event.kind === 'similarity-complete');
  assert.equal(complete.length, 1);
  assert.equal(complete[0].reordered, false);
  assert.equal(repository.view.getLatestRound(7).reordered, false);
});

test('689 严格模式：可见序真变化 → reordered=true', async () => {
  const cards = [
    cardOf({ workId: 1, postedAt: 100, owned: 1 }),
    cardOf({ workId: 2, postedAt: 200, owned: 0 }),
    cardOf({ workId: 3, postedAt: 300, owned: 0 }),
    cardOf({ workId: 4, postedAt: 400, owned: 0 }),
  ];
  const { repository, events } = await runStrictRound({ cards, matching: [2, 4] });
  const complete = events.filter((event) => event.kind === 'similarity-complete');
  assert.equal(complete.length, 1);
  assert.equal(complete[0].reordered, true);
  assert.equal(repository.view.getLatestRound(7).reordered, true);
});

// 变异守护：orderKeys 不传 strict（runner 的实际调用面）必须落在浏览模式，
// 而不是「无筛选」。把缺省改回 null 时本用例红（见报告 §4 变异红）。
test('689 orderKeys 缺省按浏览模式取数：严格模式排除已下载', () => {
  const cards = [
    cardOf({ workId: 1, postedAt: 100, owned: 1 }),
    cardOf({ workId: 2, postedAt: 200, owned: 0 }),
  ];
  const entries = waterfallOrderOf(cards).orderKeys({ artistIds: [7], clustersOf: () => [] });
  assert.deepEqual(entries.map((entry) => entry.card.workId), [2]);
});

// 同源：视图按偏好显式传 strict 出的可见序，与 runner 缺省取数的可见序逐项相同。
test('689 视图显式 strict 与 runner 缺省取数得到同一可见序', () => {
  const cards = [
    cardOf({ workId: 1, postedAt: 100, owned: 1 }),
    cardOf({ workId: 2, postedAt: 200, owned: 0 }),
    cardOf({ workId: 3, postedAt: 300, owned: 1 }),
    cardOf({ workId: 4, postedAt: 400, owned: 0 }),
  ];
  const repository = { cardsOf: (artistId) => (artistId === 7 ? cards : []) };
  const view = createWaterfallView({
    repository,
    priority: {
      pick: (dimension, isValid) => ['P', 'Y', 'D'].find((source) => isValid(source)) ?? null,
    },
    siteOriginOf: () => null,
    orderProjection: waterfallOrderOf(cards),
    similarityOf: () => null,
    selectedArtistIds: () => [7],
    clock: () => 1000,
  });
  const viewed = view.buildView({ strict: 'strict' }).items.map((card) => card.workId);
  const judged = waterfallOrderOf(cards)
    .orderKeys({ artistIds: [7], clustersOf: () => [] })
    .map((entry) => entry.card.workId);
  assert.deepEqual(viewed, [2, 4]);
  assert.deepEqual(judged, viewed);
});
