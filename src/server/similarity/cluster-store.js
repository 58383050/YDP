// B05 M5 相似域簇持久化（similarity_cluster＋similarity_cluster_member 的唯一写者）。
// 只回答一个问题：一轮的簇与成员——整体替换（含跨物化保号）与按轮读回。

import { hash } from 'node:crypto';
import { clusterKey, clusterSignature } from './cluster.js';

export function createClusterStore(db) {
  const all = (sql, ...args) => db.prepare(sql).all(...args);
  const run = (sql, ...args) => db.prepare(sql).run(...args);

  return {
    replaceClusters(roundId, artistId, clusters) {
      // 保留本轮行号和读回顺序：整体替换前按成员记住旧行 id，重插时成员命中原样带回。
      // 锚点随并入成员变化（扩员换锚点），不能作保号键；成员重叠才是同一簇的证据。
      const oldIdByMember = new Map();
      for (const row of all(
        `SELECT c.id AS id, m.work_id AS workId, m.page_key AS pageKey
           FROM similarity_cluster c JOIN similarity_cluster_member m ON m.cluster_id = c.id
          WHERE c.round_id = ?`,
        roundId,
      )) {
        oldIdByMember.set(clusterKey({ workId: row.workId, pageKey: row.pageKey }), row.id);
      }
      run('DELETE FROM similarity_cluster_member WHERE cluster_id IN (SELECT id FROM similarity_cluster WHERE round_id = ?)', roundId);
      run('DELETE FROM similarity_cluster WHERE round_id = ?', roundId);
      // 同一旧 id 不得被两个新簇复用：按「成员命中数」降序分配，命中的新簇优先认领。
      const claims = [];
      clusters.forEach((cluster, index) => {
        const hits = new Map();
        for (const member of cluster.members) {
          const oldId = oldIdByMember.get(clusterKey(member));
          if (oldId !== undefined) hits.set(oldId, (hits.get(oldId) ?? 0) + 1);
        }
        for (const [oldId, count] of hits) claims.push({ index, oldId, count });
      });
      claims.sort((a, b) => (b.count - a.count) || (a.oldId - b.oldId));
      const preservedIdByIndex = new Map();
      const usedIds = new Set();
      for (const claim of claims) {
        if (preservedIdByIndex.has(claim.index) || usedIds.has(claim.oldId)) continue;
        preservedIdByIndex.set(claim.index, claim.oldId);
        usedIds.add(claim.oldId);
      }
      for (const [index, cluster] of clusters.entries()) {
        const preservedId = preservedIdByIndex.get(index);
        const info = preservedId === undefined
          ? run(
              'INSERT INTO similarity_cluster (round_id, artist_id, anchor_work_id, anchor_page_key) VALUES (?, ?, ?, ?)',
              roundId, artistId, cluster.anchor.workId, cluster.anchor.pageKey ?? null,
            )
          : run(
              'INSERT INTO similarity_cluster (id, round_id, artist_id, anchor_work_id, anchor_page_key) VALUES (?, ?, ?, ?, ?)',
              preservedId, roundId, artistId, cluster.anchor.workId, cluster.anchor.pageKey ?? null,
            );
        const clusterId = Number(info.lastInsertRowid);
        for (const member of cluster.members) {
          run(
            'INSERT INTO similarity_cluster_member (cluster_id, work_id, page_key, qualified_new) VALUES (?, ?, ?, ?)',
            clusterId, member.workId, member.pageKey ?? null, member.qualifiedNew ?? 0,
          );
        }
      }
    },

    listClusters(roundId) {
      const rows = all('SELECT * FROM similarity_cluster WHERE round_id = ? ORDER BY id', roundId);
      return rows.map((row) => {
        const artistId = row.artist_id;
        const members = all(
          `SELECT work_id AS workId, page_key AS pageKey, qualified_new AS qualifiedNew
             FROM similarity_cluster_member WHERE cluster_id = ?`,
          row.id,
        );
        // 行号只在本轮有效。卡片、轮次和 SSE 共用定长标识，避免每张卡重复携带整组页键。
        const id = 'c' + hash('sha256', clusterSignature({ artistId, members }), 'base64url');
        return {
          id, artistId, members,
          anchor: { workId: row.anchor_work_id, pageKey: row.anchor_page_key },
        };
      });
    },
  };
}
