// A completed round owns its final projection. An older running copy can
// resolve to that round, but its children belong to the superseded projection.
export function protectCompletedSimilarity(db) {
  const finalized = new Set();
  const discardedClusters = new Set();
  const readRound = db.prepare('SELECT status FROM similarity_round WHERE id = ?');

  return {
    rememberMatch(source, targetId) {
      if (source.status === 'running' && readRound.get(targetId).status === 'completed') {
        finalized.add(source.id);
      }
    },
    shouldSkip(table, source) {
      switch (table) {
        case 'similarity_round_page':
        case 'similarity_pair':
          return finalized.has(source.round_id);
        case 'similarity_cluster':
          if (!finalized.has(source.round_id)) return false;
          discardedClusters.add(source.id);
          return true;
        case 'similarity_cluster_member':
          return discardedClusters.has(source.cluster_id);
        default:
          return false;
      }
    },
  };
}
