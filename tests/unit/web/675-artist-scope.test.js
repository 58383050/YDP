import test from 'node:test';
import assert from 'node:assert/strict';

const SIM_DIR = new URL('../../../src/server/similarity/', import.meta.url);
const { buildClusters } = await import(new URL('cluster.js', SIM_DIR));
const { planPairs } = await import(new URL('pairing.js', SIM_DIR));
const { createPairExecutor } = await import(new URL('executor.js', SIM_DIR));

function pages(prefix, count) {
  return Array.from({ length: count }, (_, index) => ({
    workId: index + 1,
    pageKey: `${prefix}-p${index + 1}`,
  }));
}

test('675-artist-scope: 跨画师配对事实不并簇，配对计划不产出跨画师页对', () => {
  const pagesA = pages('A', 3);
  const pagesB = pages('B', 2);
  const crossFact = {
    workId: pagesA[0].workId,
    pageKey: pagesA[0].pageKey,
    peerWorkId: pagesB[0].workId,
    peerPageKey: pagesB[0].pageKey,
    pairResult: 'match',
    pairState: 'completed',
    pairOrigin: 'new',
  };
  const clusters = buildClusters({ artistId: 'A', pages: pagesA, pairFacts: [crossFact] });
  assert.equal(clusters.length, 0); // 跨画师页对不成簇；未匹配单页也不是簇
  const { pending } = planPairs({
    cards: pagesA.map((card) => ({ ...card, qualifiedNew: 1 })),
    previousFacts: [],
  });
  const inScope = new Set(pagesA.map((page) => `${page.workId}|${page.pageKey}`));
  assert.equal(
    pending.every(
      (pair) => inScope.has(`${pair.workId}|${pair.pageKey}`) && inScope.has(`${pair.peerWorkId}|${pair.peerPageKey}`),
    ),
    true,
  );
});

test('675-artist-scope: executor.ensure 对同画师页对完成落账并通知', async () => {
  const saved = [];
  const notified = [];
  const executor = createPairExecutor({
    repository: {
      getCompletedPairFact: () => null,
      savePairFact: (fact) => saved.push(fact),
      recordPairFailure: () => {},
    },
    metricsOfPair: () => ({
      varianceMin: 200,
      direct: { phashDistance: 0, dhashRate: 0, correlation: 0.99, colorDifference: 0.01 },
      aligned: { eligible: true, correlation: 0.99, edgeDifference: 0.01, colorDifference: 0.01, source: null, window: null },
    }),
    comparePair: () => 'match',
    factsOf: () => Promise.resolve([{ coverState: 'known', cover: Buffer.alloc(0) }, { coverState: 'known', cover: Buffer.alloc(0) }]),
  });
  executor.subscribePairCompleted((event) => notified.push(event));
  const pair = { workId: 1, pageKey: 'A-p1', peerWorkId: 2, peerPageKey: 'A-p2' };
  const fact = await executor.ensure(pair, { artistId: 'A' });
  assert.equal(fact.pairResult, 'match');
  assert.equal(fact.pairState, 'completed');
  assert.equal(saved.length, 1);
  assert.equal(notified.length, 1);
});
