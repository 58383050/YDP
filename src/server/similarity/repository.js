// B05 M5 相似域组合根：把四个单一问题的持久化店装配成整体（本文件无 SQL、无判定）。
// 生产组合根（wiring/similarity.js）按消费方窄面分别注入：executor 只拿页对事实读写，
// read 只拿读面五函数，runner 拿推进一轮实际用到的十个函数。端口键即消费方调用面，
// 不额外分发无人读的键（最高要求 4）。

import { createRoundStore } from './round-store.js';
import { createClusterStore } from './cluster-store.js';
import { createPairStore } from './pair-store.js';
import { createDedupStore } from './dedup-store.js';
import { createSimilarityCommit } from './commit.js';
import { createRoundView } from './round-view.js';
import { createSimilarityRead } from './read.js';

export function createSimilarityStores(db, { clock = Date.now } = {}) {
  const rounds = createRoundStore(db, { clock });
  const clusters = createClusterStore(db);
  const pairs = createPairStore(db, { clock });
  const dedup = createDedupStore(db, { clock });
  const commit = createSimilarityCommit({ db, rounds, clusters });
  const view = createRoundView({ rounds, clusters });
  // 每个消费方只拿到自己问题的面：executor 只有页对事实，读面只有轮＋簇，
  // 推进一轮需要轮状态／页对读／簇写入／联合提交四者，缺一不可。
  const ports = {
    executor: {
      getCompletedPairFact: pairs.getCompletedPairFact,
      missingPairs: pairs.missingPairs,
      recordPairFailure: pairs.recordPairFailure,
      savePairFact: pairs.savePairFact,
      savePairFacts: pairs.savePairFacts,
    },
    read: createSimilarityRead({ rounds, clusters, pairs, dedup, view }),
    runner: {
      startRound: rounds.startRound,
      listRunningRounds: rounds.listRunningRounds,
      readRunningRound: rounds.readRunningRound,
      expandRunningRound: rounds.expandRunningRound,
      getLatestCompletedRound: rounds.getLatestCompletedRound,
      listClusters: clusters.listClusters,
      listPairFacts: pairs.listPairFacts,
      listCompletedPairFacts: pairs.listCompletedPairFacts,
      materializeRunningClusters: commit.materializeRunningClusters,
      completeRound: commit.completeRound,
    },
  };
  return { rounds, clusters, pairs, dedup, commit, view, ports };
}

