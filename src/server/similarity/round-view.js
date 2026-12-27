// B05 M5 相似域轮次读面投影：对外读的轮事实必须携带该轮簇投影（读面唯一来源）。
// 只回答一个问题：一轮对外长什么样——轮身份／完成事实／重排旗标＋簇；不写库、不持事务。
// 轮与簇各自来自 round-store／cluster-store，本文件只做两者的一次读合并。

export function createRoundView({ rounds, clusters }) {
  function withClusters(round) {
    return round ? { ...round, residual: round.status === 'running', clusters: clusters.listClusters(round.roundId) } : null;
  }

  return {
    getRoundById(query) {
      return withClusters(rounds.getRoundById(query));
    },

    getLatestRound(artistId) {
      const latest = withClusters(rounds.getLatestRound(artistId));
      if (!latest) return null;
      const earlierActive = rounds.listRunningRounds({ artistId })
        .filter(({ id }) => id !== latest.roundId)
        .map(({ id }) => withClusters(rounds.getRoundById({ artistId, roundId: id })));
      return { ...latest, earlierActive };
    },

    listCompletedRoundsAfter(artistId, options) {
      const page = rounds.listCompletedRoundsAfter(artistId, options);
      return { ...page, rounds: page.rounds.map(withClusters) };
    },
  };
}
