// B05 M5 相似域对外读面（R2-B03）：HTTP 与瀑布流视图只认这里的函数签名，
// 不拿域包裹对象去猜仓库方法、也不直接消费仓库对象本身。
import { buildClusters, clusterKey } from './cluster.js';

export function createSimilarityRead({ rounds, clusters, pairs = null, dedup = null, view }) {
  // 新站图刚通过准入匹配、但相似轮尚未 completed 时，基于 similarity_pair 已落盘 match 事实即时补齐完整连通簇。
  function effectiveClustersOf(artistId) {
    const latest = rounds.getLatestCompletedRound(artistId);
    const existing = latest ? clusters.listClusters(latest.roundId) : [];
    const matchPairs = pairs?.listCompletedPairFacts?.(artistId, { matchesOnly: true }) ?? [];
    if (matchPairs.length === 0) return existing;

    const clusterIdByKey = new Map();
    const pageByKey = new Map();
    const pairFacts = [];
    for (const cluster of existing) {
      const members = cluster.members ?? [];
      for (const member of members) {
        const key = clusterKey(member);
        clusterIdByKey.set(key, cluster.id);
        pageByKey.set(key, member);
      }
      for (let i = 1; i < members.length; i += 1) {
        pairFacts.push({
          workId: members[0].workId,
          pageKey: members[0].pageKey,
          peerWorkId: members[i].workId,
          peerPageKey: members[i].pageKey,
          pairResult: 'match',
          pairState: 'completed',
        });
      }
    }

    let hasNewLink = false;
    for (const fact of matchPairs) {
      const leftKey = clusterKey({ workId: fact.workId, pageKey: fact.pageKey });
      const rightKey = clusterKey({ workId: fact.peerWorkId, pageKey: fact.peerPageKey });
      const leftId = clusterIdByKey.get(leftKey);
      const rightId = clusterIdByKey.get(rightKey);
      if (leftId == null || leftId !== rightId) hasNewLink = true;
      if (!pageByKey.has(leftKey)) pageByKey.set(leftKey, { workId: fact.workId, pageKey: fact.pageKey, qualifiedNew: 1 });
      if (!pageByKey.has(rightKey)) pageByKey.set(rightKey, { workId: fact.peerWorkId, pageKey: fact.peerPageKey, qualifiedNew: 1 });
      pairFacts.push(fact);
    }
    if (!hasNewLink) return existing;

    return buildClusters({ artistId, pages: [...pageByKey.values()], pairFacts }).map((cluster) => {
      const preservedId = cluster.members.map((m) => clusterIdByKey.get(clusterKey(m))).find((id) => id != null);
      return { id: preservedId ?? `live-${clusterKey(cluster.anchor)}`, ...cluster };
    });
  }

  return {
    getRoundById: (query) => view.getRoundById(query),
    getLatestRound: (artistId) => view.getLatestRound(artistId),
    getLatestCompletedRound: (artistId) => rounds.getLatestCompletedRound(artistId),
    listClusters: (roundId) => clusters.listClusters(roundId),
    effectiveClustersOf,
    listDedupLinks: (artistId) => dedup?.listActiveLinks(artistId) ?? [],
    listCompletedRoundsAfter: (artistId, options) => view.listCompletedRoundsAfter(artistId, options),
  };
}
