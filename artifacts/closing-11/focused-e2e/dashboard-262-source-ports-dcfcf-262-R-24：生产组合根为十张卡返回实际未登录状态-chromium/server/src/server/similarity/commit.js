// B05 M5 相似域跨店提交（唯一协调者）：一轮的最终簇与完成状态必须同一事务落地。
// 只有本文件同时持有簇店与轮店：簇的整轮替换与「running → completed」迁移不能分两次提交，
// 否则读面会看到「已完成但簇还是上一版」的中间态（GM-301/320）。SQL 仍在各店，本文件只定事务边界。

import { withTransaction } from '../db.js';

export function createSimilarityCommit({ db, rounds, clusters }) {
  return {
    // 物化只写 running 轮：陈旧入口的事务内条件读失败即零变更。
    // 同一物化既落账，也是逐组事件的 before／after 来源。
    materializeRunningClusters({ roundId, build }) {
      return withTransaction(db, () => {
        const row = rounds.runningRoundOf(roundId);
        if (!row) return null;
        const before = clusters.listClusters(roundId);
        clusters.replaceClusters(roundId, row.artistId, build(rounds.listRoundPages(roundId)));
        return { before, after: clusters.listClusters(roundId) };
      });
    },

    // 完成是持久层的一次条件迁移：只有 running → completed 那次写入生效，返回 { reordered } 或 null。
    // build(pages)→簇、decide(clusters)→reordered 都是调用方的纯领域函数，本层只持事务边界。
    completeRound({ roundId, build, decide }) {
      return withTransaction(db, () => {
        const row = rounds.runningRoundOf(roundId);
        if (!row) return null;
        const finalClusters = build(rounds.listRoundPages(roundId));
        const reordered = decide(finalClusters);
        clusters.replaceClusters(roundId, row.artistId, finalClusters);
        return rounds.markCompleted({ roundId, reordered }) ? { reordered } : null;
      });
    },
  };
}
