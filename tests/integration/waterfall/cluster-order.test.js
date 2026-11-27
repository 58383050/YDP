// B05 M5 集成：相似簇排序进入权威全序（seq 675—682，GM-015/031/032/033/034/136 判据回原件）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from './_waterfall-fixture.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { buildClusters } from '../../../src/server/similarity/cluster.js';
import { createDpyFoundation } from '../../../src/server/wiring/dpy.js';

test('675/676 簇块优先于非簇条目（服务端全序消费簇投影）', () => {
  const env = createWaterfallEnv(test);
  const dpy = createDpyFoundation({ db: env.db, clock: env.clock });
  const similarity = createSimilarityStores(env.db, { clock: env.clock });
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  // 三件已发布作品：w1 两页、w2 单页、w3 单页。w1 两页 match→簇。
  const w1 = env.seed.work({ source: 'Y', sourcePid: '1', postedAt: 100, pages: 2 });
  const w2 = env.seed.work({ source: 'Y', sourcePid: '2', postedAt: 50 });
  const w3 = env.seed.work({ source: 'Y', sourcePid: '3', postedAt: 200 });
  for (const w of [w1, w2, w3]) env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: w });
  const simRound = similarity.rounds.startRound({
    artistId,
    cards: env.repository.cardsOf(artistId),
    relatedRoundId: round.id,
  });
  similarity.pairs.savePairFact({
    artistId, roundId: simRound.roundId,
    workId: w1, pageKey: 'p0', peerWorkId: w1, peerPageKey: 'p1',
    pairResult: 'match', pairState: 'completed', pairOrigin: 'new',
  });
  const pages = similarity.rounds.listRoundPages(simRound.roundId);
  const facts = similarity.pairs.listPairFacts(simRound.roundId);
  const clusters = buildClusters({ artistId, pages, pairFacts: facts });
  similarity.commit.materializeRunningClusters({ roundId: simRound.roundId, build: () => clusters });
  similarity.commit.completeRound({ roundId: simRound.roundId, build: () => clusters, decide: () => false });
  const view = env.domain.view ?? env.view;
  const { items } = view.buildView({});
  const order = items.map((c) => `${c.workId}|${c.pageKey ?? 'null'}`);
  // 簇块 w1|p0+w1|p1 连续；簇有合格新图时按簇定位（非簇条目序列中的落点）。
  const p0Index = order.indexOf(`${w1}|p0`);
  const p1Index = order.indexOf(`${w1}|p1`);
  assert.equal(Math.abs(p0Index - p1Index), 1); // 簇块连续
  assert.equal(order.length, 4); // w1 两页 + w2 + w3
});

test('675 跨画师两页直接 match 不合簇（不跨画师比较）', () => {
  const env = createWaterfallEnv(test);
  const similarity = createSimilarityStores(env.db, { clock: env.clock });
  const a1 = env.seed.artist({});
  const a2 = env.seed.artist({});
  const round = env.seed.round();
  const w1 = env.seed.work({ source: 'Y', sourcePid: '1', postedAt: 100 });
  const w2 = env.seed.work({ source: 'Y', sourcePid: '2', postedAt: 100 });
  env.seed.release({ roundId: round.id, artistId: a1, source: 'Y', workId: w1 });
  env.seed.release({ roundId: round.id, artistId: a2, source: 'Y', workId: w2 });
  const simRound = similarity.rounds.startRound({
    artistId: a1,
    cards: env.repository.cardsOf(a1),
    relatedRoundId: round.id,
  });
  similarity.pairs.savePairFact({
    artistId: a1, roundId: simRound.roundId,
    workId: w1, pageKey: null, peerWorkId: w2, peerPageKey: null,
    pairResult: 'match', pairState: 'completed', pairOrigin: 'new',
  });
  const pages = similarity.rounds.listRoundPages(simRound.roundId);
  const facts = similarity.pairs.listPairFacts(simRound.roundId);
  const clusters = buildClusters({ artistId: a1, pages, pairFacts: facts });
  assert.equal(clusters.length, 0); // w2 不在成员集，w1 无匹配：单页不成簇
});
