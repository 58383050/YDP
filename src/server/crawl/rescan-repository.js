// rescan_queue 与 rescan_execution_round 的唯一写者（按表边界从 crawl/repository.js 拆出，
// 组合回 repository 保持调用面不变）。
import { withTransaction } from '../db.js';

const ACTIVE_TASK_STATES = "('queued', 'running', 'yielding')";

export function createRescanRepository({ db, one, all, run }) {
  return {
    recordRescanExecution(rescanId, roundId) {
      run('INSERT OR IGNORE INTO rescan_execution_round (rescan_id, round_id) VALUES (?, ?)', rescanId, roundId);
    },
    recoverRescans(now) {
      run("UPDATE rescan_queue SET status='queued', updated_at=? WHERE status IN ('running','failed_retryable')", now);
    },

    // 626/634：同画师重复提交合并为一项、保留最早排队位（queued/running 在队即合并）。
    enqueueRescan({ artistId, now }) {
      return withTransaction(db, () => {
        const existing = one(
          "SELECT * FROM rescan_queue WHERE artist_id = ? AND status IN ('queued', 'running') ORDER BY id LIMIT 1",
          artistId,
        );
        if (existing) return { entry: existing, merged: true };
        const originRow = one(
          'SELECT round_id FROM crawl_task WHERE artist_id = ? ORDER BY id DESC LIMIT 1',
          artistId,
        );
        const info = run(
          'INSERT INTO rescan_queue (artist_id, status, origin_round_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
          artistId, 'queued', originRow?.round_id ?? null, now, now,
        );
        return { entry: this.getRescan(Number(info.lastInsertRowid)), merged: false };
      });
    },

    claimNextRescan(artistId, { eligible = null, now = Date.now() } = {}) {
      return withTransaction(db, () => {
        const artist = artistId == null ? [] : [artistId];
        const baseSql = `SELECT id, artist_id, status, origin_round_id, created_at, updated_at FROM (
          SELECT id, artist_id, status, origin_round_id, created_at, updated_at
          FROM rescan_queue WHERE status = 'queued'
          ${artist.length ? 'AND artist_id = ?' : ''}
          ORDER BY artist_id IN artist_selection DESC, id LIMIT -1
        ) q WHERE NOT EXISTS (SELECT 1 FROM crawl_task t JOIN crawl_round r ON r.id = t.round_id
          WHERE t.artist_id = q.artist_id AND t.status IN ${ACTIVE_TASK_STATES} AND r.kind = 'incremental')`;
        let chosen = null;
        if (!eligible) {
          chosen = one(`${baseSql} LIMIT 1`, ...artist) ?? null;
        } else {
          for (const candidate of all(baseSql, ...artist)) {
            if (eligible(candidate)) {
              chosen = candidate;
              break;
            }
          }
        }
        if (!chosen) return null;
        const changed = run(
          "UPDATE rescan_queue SET status = 'running', updated_at = ? WHERE id = ? AND status = 'queued'",
          now, chosen.id,
        );
        if (!changed.changes) return null;
        return this.getRescan(chosen.id);
      });
    },

    getRescan(id) {
      return one('SELECT * FROM rescan_queue WHERE id = ?', id) ?? null;
    },

    updateRescan(id, { status, now = Date.now() }) {
      run('UPDATE rescan_queue SET status = ?, updated_at = ? WHERE id = ?', status, now, id);
      return this.getRescan(id);
    },

    touchRescan(id, now) {
      run("UPDATE rescan_queue SET updated_at = ? WHERE id = ? AND status = 'running'", now, id);
    },

    listRescanByStatus(statuses) {
      const marks = statuses.map(() => '?').join(', ');
      return all(`SELECT * FROM rescan_queue WHERE status IN (${marks}) ORDER BY id`, ...statuses);
    },

    // 回收无活跃非超时任务承载的僵尸 running 重扫条目。
    reclaimStaleRescans(cutoffTs, now) {
      return withTransaction(db, () => {
        const stale = all(
          `SELECT q.* FROM rescan_queue q
           WHERE q.status = 'running' AND q.updated_at <= ?
             AND NOT EXISTS (
               SELECT 1 FROM rescan_execution_round rer
               JOIN crawl_task t ON t.round_id = rer.round_id
               WHERE rer.rescan_id = q.id AND t.status = 'running' AND t.updated_at > ?
             )
           ORDER BY q.id`,
          cutoffTs, cutoffTs,
        );
        for (const row of stale) {
          run("UPDATE rescan_queue SET status = 'queued', updated_at = ? WHERE id = ? AND status = 'running'", now, row.id);
        }
        return stale;
      });
    },
  };
}
