// 跨站图片大集合页级去重事实持久层（work_dedup_pair 的唯一写者）。
// 键规范化复用 similarity/pairing.js#normalizePair，人工裁决（manual_*）不被自动复核覆写。
import { createStatements } from '../db/statements.js';
import { normalizePair } from './pairing.js';

const COLUMNS = `work_id AS workId, page_key AS pageKey, peer_work_id AS peerWorkId, peer_page_key AS peerPageKey,
                 decision, basis, metrics_json AS metricsJson, updated_at AS updatedAt`;

export function createDedupStore(db, { clock = Date.now } = {}) {
  const { one, all, run } = createStatements(db);

  function saveDecision({ artistId, workId, pageKey, peerWorkId, peerPageKey, decision, basis, metrics = null }) {
    const n = normalizePair({ workId, pageKey, peerWorkId, peerPageKey });
    const isManual = decision === 'manual_merged' || decision === 'manual_separated';
    const metricsJson = metrics == null ? null : (typeof metrics === 'string' ? metrics : JSON.stringify(metrics));
    const whereClause = isManual
      ? ''
      : " WHERE work_dedup_pair.decision NOT IN ('manual_merged', 'manual_separated')";
    run(
      `INSERT INTO work_dedup_pair
         (artist_id, work_id, page_key, peer_work_id, peer_page_key, decision, basis, metrics_json, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(work_id, ifnull(page_key, ''), peer_work_id, ifnull(peer_page_key, '')) DO UPDATE SET
         artist_id = excluded.artist_id,
         decision = excluded.decision,
         basis = excluded.basis,
         metrics_json = excluded.metrics_json,
         updated_at = excluded.updated_at${whereClause}`,
      artistId,
      n.leftPage.workId, n.leftPage.pageKey,
      n.rightPage.workId, n.rightPage.pageKey,
      decision,
      basis,
      metricsJson,
      clock(),
    );
  }

  function getDecision(pair) {
    const n = normalizePair(pair);
    return one(
      `SELECT ${COLUMNS} FROM work_dedup_pair
        WHERE work_id = ? AND ifnull(page_key, '') = ifnull(?, '')
          AND peer_work_id = ? AND ifnull(peer_page_key, '') = ifnull(?, '')`,
      n.leftPage.workId, n.leftPage.pageKey, n.rightPage.workId, n.rightPage.pageKey,
    ) ?? null;
  }

  function listActiveLinks(artistId) {
    return all(
      `SELECT ${COLUMNS} FROM work_dedup_pair
        WHERE artist_id = ? AND decision IN ('strong_dup', 'md5_equal', 'manual_merged', 'manual_separated')`,
      artistId,
    );
  }

  function listPendingMatchPairs(artistId) {
    return all(
      `SELECT sp.work_id AS workId, sp.page_key AS pageKey,
              sp.peer_work_id AS peerWorkId, sp.peer_page_key AS peerPageKey
         FROM similarity_pair sp
        WHERE sp.artist_id = ? AND sp.pair_state = 'completed' AND sp.pair_result = 'match'
          AND NOT EXISTS (
            SELECT 1 FROM work_dedup_pair wd
             WHERE wd.work_id = sp.work_id AND ifnull(wd.page_key, '') = ifnull(sp.page_key, '')
               AND wd.peer_work_id = sp.peer_work_id AND ifnull(wd.peer_page_key, '') = ifnull(sp.peer_page_key, '')
          )`,
      artistId,
    );
  }

  return { saveDecision, getDecision, listActiveLinks, listPendingMatchPairs };
}
