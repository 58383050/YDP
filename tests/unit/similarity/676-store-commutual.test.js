// B05 M5 整改 r39（二审 r16 R16-01）：簇持久化与逐对事实必须共灭。
// 反证方式与二审同款：在真实迁移库上删掉问题对应的表，看「移走该问题」是否让它的全部输出一起失效，
// 而另一个问题的生产调用仍可用。两向各一条，任一方向出现「另一问题仍能用同一入口服务」即为红。
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createPairExecutor } from '../../../src/server/similarity/executor.js';
import { createSimilarityRunner } from '../../../src/server/similarity/runner.js';

const CARDS = [
  { workId: 1, pageKey: null, qualifiedNew: 1 },
  { workId: 2, pageKey: null },
];

function executorOf(stores) {
  return createPairExecutor({
    repository: stores.ports.executor,
    metricsOfPair: async () => ({}),
    comparePair: () => 'match',
    factsOf: async (pair) => [
      { workId: pair.workId, pageKey: pair.pageKey, cover: Buffer.alloc(8), coverState: 'ready' },
      { workId: pair.peerWorkId, pageKey: pair.peerPageKey, cover: Buffer.alloc(8), coverState: 'ready' },
    ],
  });
}

function runnerOf(stores, executor) {
  return createSimilarityRunner({
    repository: stores.ports.runner,
    executor,
    publish: () => {},
    cardsOf: () => CARDS,
    orderOf: () => [],
    relatedRoundOf: () => null,
    roundSettledOf: () => true,
    warmAdmitted: () => {},
  });
}

test('676/R16-01 删簇两表：页对生产调用仍可用，簇相关调用如实报错', async () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  db.exec('DROP TABLE similarity_cluster_member; DROP TABLE similarity_cluster;');
  const stores = createSimilarityStores(db, { clock: () => 1000 });
  const executor = executorOf(stores);

  const round = stores.rounds.startRound({ artistId: 7, cards: CARDS, relatedRoundId: null });
  assert.equal(stores.rounds.listRunningRounds({ artistId: 7 }).length, 1, '开轮与运行范围仍可用');

  const fact = await executor.ensure(
    { workId: 1, pageKey: null, peerWorkId: 2, peerPageKey: null },
    { artistId: 7, roundId: round.roundId },
  );
  assert.equal(fact.pairResult, 'match', '逐对事实仍能落账');
  assert.equal(stores.pairs.listPairFacts(round.roundId).length, 1, '页对读面仍可用');
  assert.equal(
    stores.pairs.getCompletedPairFact({ workId: 2, pageKey: null, peerWorkId: 1, peerPageKey: null })?.pairResult,
    'match',
    '无序键复用仍可用',
  );

  assert.throws(() => stores.clusters.listClusters(round.roundId), /no such table: similarity_cluster/);
  await assert.rejects(
    () => runnerOf(stores, executor).runPending({ artistId: 7 }),
    /no such table: similarity_cluster/,
    '簇物化是簇问题的输出：表没了，推进不得假装成功',
  );
});

test('676/R16-01 反向只删页对表：簇读面仍可用，页对相关调用如实报错', async () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const stores = createSimilarityStores(db, { clock: () => 1000 });
  const round = stores.rounds.startRound({ artistId: 7, cards: CARDS, relatedRoundId: null });
  stores.commit.materializeRunningClusters({
    roundId: round.roundId,
    build: () => [{ anchor: { workId: 1, pageKey: null }, members: [{ workId: 1, pageKey: null }, { workId: 2, pageKey: null }] }],
  });
  db.exec('DROP TABLE similarity_pair;');

  assert.equal(stores.ports.read.listClusters(round.roundId).length, 1, '簇读面仍可用');
  assert.equal(stores.ports.read.getLatestRound(7).clusters[0].members.length, 2, '轮读面的簇投影仍可用');
  assert.throws(() => stores.pairs.listPairFacts(round.roundId), /no such table: similarity_pair/);
});
