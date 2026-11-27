// B05 M5：runner 的重排判定（GM-319）消费 WF/ORDER 的真实投影表示。
// 用例把真实 orderKeys 与真实簇绑定，钉住「同一表示」这一事实：条目带 card，
// 键序列覆盖全部可见页。若投影改成「簇块 → 块内页」，键序列退化为空，
// orderChanged 恒 false（重排判定失效），本用例即红。
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { createWaterfallOrder } from '../../../src/server/waterfall/order.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { buildClusters, clusterKey } from '../../../src/server/similarity/cluster.js';

test('688 重排判定消费真实全序投影：条目带 card，键序列覆盖全部可见页', () => {
  const env = createWaterfallEnv(test);
  const order = createWaterfallOrder({
    repository: env.repository,
    prefs: env.prefs,
    priority: env.priority,
    markers: [],
    postedAtOfSource: env.postedAt.postedAtOfSource,
    recoveryOf: env.recovery.recoveryOf,
  });
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const multi = env.seed.work({ source: 'Y', sourcePid: '1', postedAt: 100, pages: 2 });
  const newer = env.seed.work({ source: 'Y', sourcePid: '2', postedAt: 300 });
  const middle = env.seed.work({ source: 'Y', sourcePid: '3', postedAt: 200 });
  for (const workId of [multi, newer, middle]) {
    env.seed.release({ roundId: round.id, artistId, source: 'Y', workId });
  }

  const similarity = createSimilarityStores(env.db, { clock: env.clock });
  const simRound = similarity.rounds.startRound({
    artistId,
    cards: env.repository.cardsOf(artistId),
    relatedRoundId: round.id,
  });
  similarity.pairs.savePairFact({
    artistId,
    roundId: simRound.roundId,
    workId: multi,
    pageKey: 'p0',
    peerWorkId: multi,
    peerPageKey: 'p1',
    pairResult: 'match',
    pairState: 'completed',
    pairOrigin: 'new',
  });
  const pages = similarity.rounds.listRoundPages(simRound.roundId);
  const facts = similarity.pairs.listPairFacts(simRound.roundId);
  const clusters = buildClusters({ artistId, pages, pairFacts: facts });
  const merged = clusters.filter((cluster) => cluster.members.length > 1);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].members.length, 2);

  const entries = order.orderKeys({ artistIds: [artistId], clustersOf: () => clusters });
  const visible = env.repository.cardsOf(artistId);
  assert.equal(entries.length, visible.length);
  for (const entry of entries) {
    assert.equal(typeof clusterKey(entry.card), 'string');
  }

  const keys = entries.map((entry) => clusterKey(entry.card));
  assert.ok(keys.length > 0);
  assert.equal(new Set(keys).size, keys.length);
  const memberIndexes = merged[0].members.map((member) => keys.indexOf(clusterKey(member)));
  assert.ok(memberIndexes.every((index) => index >= 0));
  assert.equal(Math.abs(memberIndexes[0] - memberIndexes[1]), 1);
});

// r15-04 S-02：排序工厂没有站点函数读取点（唯一读者在 view.js 的装配边）。
// 工厂只保留它真正读取的键；站点事实一旦被注入也不影响出料，因为它没有消费点。
// 「形参表里没有这个键」由 `rg -n "siteOriginOf" src/server/waterfall/order.js` 静态核，
// 不在用例里再读一遍源码文本（同一事实只留一处表示，2026-11-03 裁定）。
test('688 排序工厂无 siteOriginOf 读取点：注入抛错函数也不参与出料', () => {
  const env = createWaterfallEnv(test);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const workId = env.seed.work({ source: 'Y', sourcePid: '9', postedAt: 100 });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId });

  const base = {
    repository: env.repository,
    prefs: env.prefs,
    priority: env.priority,
    markers: [],
    postedAtOfSource: env.postedAt.postedAtOfSource,
    recoveryOf: () => false,
  };
  const plain = createWaterfallOrder(base);
  const keys = plain.orderKeys({ artistIds: [artistId], clustersOf: () => [] }).map((entry) => entry.card.workId);
  assert.deepEqual(keys, [workId]);

  // 注入「一调用就抛错」的同名字段：出料逐项相同，说明没有消费点。
  const withExtra = createWaterfallOrder({ ...base, siteOriginOf: () => { throw new Error('无读取方'); } });
  assert.deepEqual(
    withExtra.orderKeys({ artistIds: [artistId], clustersOf: () => [] }).map((entry) => entry.card.workId),
    keys,
  );
});

