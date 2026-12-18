// B05 M5 整改 r40（二审 r17 R17-02／R17-03）：组合根只交出窄端口，不保留旧平面形状。
// R17-02：旧扁平仓库导出必须不存在，生产读面仍完成一整轮。
// R17-03：runner／executor 端口键集合＝消费方真实调用面，多一个键即为给不存在的东西加公开面。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import * as repositoryModule from '../../../src/server/similarity/repository.js';
import { createPairExecutor } from '../../../src/server/similarity/executor.js';
import { createSimilarityRunner } from '../../../src/server/similarity/runner.js';

const { createSimilarityStores } = repositoryModule;

test('676/R17-02 组合根不再导出旧平面仓库', () => {
  assert.deepEqual(Object.keys(repositoryModule).sort(), ['createSimilarityStores']);
  assert.equal(repositoryModule.createSimilarityRepository, undefined, '旧平面接口不得以任何名字留在生产模块');
});

test('676/R17-02 src 内无旧平面仓库的消费方', () => {
  const offenders = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = `${dir}/${entry.name}`;
      if (entry.isDirectory()) walk(full);
      else if (/\.m?js$/.test(entry.name) && fs.readFileSync(full, 'utf8').includes('createSimilarityRepository')) {
        offenders.push(full);
      }
    }
  };
  walk('src');
  assert.deepEqual(offenders, []);
});

test('676/R17-03 端口键集合＝消费方真实调用面', () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const stores = createSimilarityStores(db, { clock: () => 1000 });

  assert.deepEqual(Object.keys(stores.ports.executor).sort(), [
    'getCompletedPairFact',
    'missingPairs',
    'recordPairFailure',
    'savePairFact',
    'savePairFacts',
  ]);
  assert.deepEqual(Object.keys(stores.ports.runner).sort(), [
    'completeRound',
    'expandRunningRound',
    'getLatestCompletedRound',
    'listClusters',
    'listCompletedPairFacts',
    'listPairFacts',
    'listRunningRounds',
    'materializeRunningClusters',
    'readRunningRound',
    'startRound',
  ]);
});

test('676/R17-03 裁剪后的端口仍能完成真实一轮', async () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const stores = createSimilarityStores(db, { clock: () => 1000 });
  const cards = [
    { workId: 1, pageKey: null, qualifiedNew: 1 },
    { workId: 2, pageKey: null, qualifiedNew: 0 },
  ];
  const executor = createPairExecutor({
    repository: stores.ports.executor,
    metricsOfPair: async () => ({}),
    comparePair: () => 'match',
    factsOf: async (pair) => [
      { workId: pair.workId, pageKey: pair.pageKey, cover: Buffer.alloc(8), coverState: 'ready' },
      { workId: pair.peerWorkId, pageKey: pair.peerPageKey, cover: Buffer.alloc(8), coverState: 'ready' },
    ],
  });
  const runner = createSimilarityRunner({
    repository: stores.ports.runner,
    executor,
    publish: () => {},
    cardsOf: () => cards,
    orderOf: () => [],
    relatedRoundOf: () => null,
    roundSettledOf: () => true,
    warmAdmitted: () => {},
  });

  runner.startForSelection([7]);
  await runner.runPending({ artistId: 7 });

  const latest = stores.ports.read.getLatestRound(7);
  assert.equal(latest.status, 'completed');
  assert.equal(latest.completedSeq, 1);
});
