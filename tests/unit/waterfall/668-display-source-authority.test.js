// B05 M5 整改 r10-b07（最高要求 5）：展示来源只在 WF/ORDER 判定一次，VIEW 只读卡片上已经算好的结果。
// 变异守护：view 若退回 displaySourceOf(card.sources, priority.pick) 自算，本用例红——
// 这里给 view 的 priority 会在原实现下选出 Y，而 order 的权威结果是 P。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallOrder } from '../../../src/server/waterfall/order.js';
import { createWaterfallView } from '../../../src/server/waterfall/view.js';
import { WATERFALL_STRICT } from '../../../src/server/platform/ui-pref-catalog.js';

const cards = [
  {
    workId: 1,
    artistId: 7,
    pageKey: null,
    sources: [
      { source: 'Y', sourcePid: 'y1', postedAt: 100, status: 'ok' },
      { source: 'P', sourcePid: 'p1', postedAt: 200, status: 'ok' },
    ],
    tags: [],
    relPath: null,
    presented: 0,
    owned: 0,
  },
];

function orderOf(cards) {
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

test('668 展示来源随卡片出料：view 只读 order 的判定，不复算第二套', () => {
  const order = orderOf(cards);
  const authoritative = order.orderKeys({ artistIds: [7], clustersOf: () => [] })[0].card.displaySource;
  assert.equal(authoritative, 'P', 'order 的权威选择＝P');

  const view = createWaterfallView({
    repository: {},
    // 变异触发面：若 view 自行按 priority 复算，会选出 Y 而不是卡片上的 P。
    priority: { pick: (dimension, isValid) => ['Y', 'P', 'D'].find((source) => isValid(source)) ?? null },
    siteOriginOf: () => null,
    orderProjection: order,
    similarityOf: () => null,
    selectedArtistIds: () => [7],
    clock: () => 1000,
  });
  const items = view.buildView({ strict: 'strict' }).items;
  assert.equal(items.length, 1);
  assert.equal(items[0].displaySource, authoritative, 'view 出的展示来源必须就是 order 卡片上的那一个');
});
