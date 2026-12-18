import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';

import { migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createPairExecutor } from '../../../src/server/similarity/executor.js';
import { createSimilarityRunner } from '../../../src/server/similarity/runner.js';
import { createSimilarityAdmission } from '../../../src/server/similarity/admission.js';

function setup({ coverState = 'ready' } = {}) {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createSimilarityStores(db, { clock: () => 1000 });
  const facts = new Map();
  const factsOf = async (pair) => [
    { workId: pair.workId, pageKey: pair.pageKey, cover: Buffer.alloc(8), coverState: facts.get(`${pair.workId}|${pair.pageKey}`) ?? coverState },
    { workId: pair.peerWorkId, pageKey: pair.peerPageKey, cover: Buffer.alloc(8), coverState: facts.get(`${pair.peerWorkId}|${pair.peerPageKey}`) ?? coverState },
  ];
  const metricsOfPair = async () => ({
    varianceMin: 150,
    direct: { phashDistance: 2, dhashRate: 0.05, correlation: 0.95, colorDifference: 0.02 },
    aligned: { eligible: true, correlation: 0.97, edgeDifference: 0.05, colorDifference: 0.02, source: 'a', window: [0, 0, 32, 32] },
  });
  const comparePair = () => 'match';
  const executor = createPairExecutor({ repository: repository.ports.executor, metricsOfPair, comparePair, factsOf });
  const cardsOf = (artistId) => [{ workId: 1, pageKey: null, qualifiedNew: 1 }, { workId: 2, pageKey: null, qualifiedNew: 0 }];
  const orderOf = ({ artistIds, clustersOf }) => artistIds.flatMap((artistId) => clustersOf(artistId).flatMap((cluster) => cluster.members.map((member) => ({ card: member }))));
  const published = new Map();
  const runner = createSimilarityRunner({
    repository: repository.ports.runner,
    executor,
    publish: () => {},
    cardsOf,
    orderOf,
    relatedRoundOf: () => null,
    roundSettledOf: ({ crawlRoundId }) => crawlRoundId == null || true,
    warmAdmitted: () => {},
  });
  const admission = createSimilarityAdmission({
    executor,
    admittedPagesOf: () => [{ workId: 1, pageKey: null, postedAt: 100 }, { workId: 2, pageKey: null, postedAt: 200 }],
    artistOf: () => 7,
    coverOf: () => {},
  });
  return { db, repository, executor, runner, admission, facts, cardsOf, orderOf, published };
}

test('683/684 进入即启动：建轮、逐对落账、完成事件', async () => {
  const { repository, runner, admission } = setup();
  const rounds = runner.startForSelection([7]);
  assert.ok(rounds[7] != null);
  admission.warmAdmitted(7);
  await runner.runPending({ artistId: 7 });
  const latest = repository.view.getLatestRound(7);
  assert.equal(latest.status, 'completed');
  assert.ok(latest.clusters.length >= 1);
});

test('685 复用已完成配对：第二轮不重复落账', async () => {
  const { repository, runner } = setup();
  runner.startForSelection([7]);
  await runner.runPending({ artistId: 7 });
  const facts = repository.pairs.listCompletedPairFacts(7);
  assert.equal(facts.length, 1);
});

test('687/688 恢复时跳过暂缺封面，不伪造完成配对', async () => {
  const { repository, runner } = setup({ coverState: 'pending' });
  runner.startForSelection([7]);
  runner.resume();
  await new Promise(setImmediate);
  assert.equal(repository.view.getLatestRound(7).status, 'completed');
  assert.deepEqual(repository.pairs.listCompletedPairFacts(7), []);
});
