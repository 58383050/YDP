// B05 M5 相似域对外读面（R2-B03）：HTTP 与瀑布流视图只认这里的函数签名，
// 不拿域包裹对象去猜仓库方法、也不直接消费仓库对象本身。

export function createSimilarityRead({ rounds, clusters, view }) {
  return {
    getRoundById: (query) => view.getRoundById(query),
    getLatestRound: (artistId) => view.getLatestRound(artistId),
    getLatestCompletedRound: (artistId) => rounds.getLatestCompletedRound(artistId),
    listClusters: (roundId) => clusters.listClusters(roundId),
    listCompletedRoundsAfter: (artistId, options) => view.listCompletedRoundsAfter(artistId, options),
  };
}
