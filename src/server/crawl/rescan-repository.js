// rescan_queue 与 rescan_execution_round 的唯一写者（按表边界从 crawl/repository.js 拆出，
// 组合回 repository 保持调用面不变）。
import { withTransaction } from '../db.js';

const ACTIVE_TASK_STATES = "('queued', 'running', 'yielding')";
const NO_ACTIVE_INCREMENTAL = (alias) => `NOT EXISTS (
  SELECT 1 FROM crawl_task t JOIN crawl_round r ON r.id = t.round_id
  WHERE t.artist_id = ${alias}.artist_id AND t.status IN ${ACTIVE_TASK_STATES} AND r.kind = 'incremental'
)`;
const DEFAULT_CLAIM_PAGE_SIZE = 24;

export function createRescanRepository({ db, one, all, run }) {
  const bucketSql = (selected) => `SELECT q.id, q.artist_id, q.status, q.origin_round_id, q.created_at, q.updated_at
    FROM rescan_queue q
    WHERE q.status = 'queued' AND q.id > ?
      AND q.artist_id ${selected ? 'IN' : 'NOT IN'} artist_selection
      AND ${NO_ACTIVE_INCREMENTAL('q')}
    ORDER BY q.id LIMIT ?`;
  const selectedBucketSql = bucketSql(true);
  const unselectedBucketSql = bucketSql(false);
  const artistSql = `SELECT q.id, q.artist_id, q.status, q.origin_round_id, q.created_at, q.updated_at
    FROM rescan_queue q
    WHERE q.status = 'queued' AND q.artist_id = ?
      AND ${NO_ACTIVE_INCREMENTAL('q')}
    ORDER BY q.id`;
  const claimRowSql = `UPDATE rescan_queue SET status = 'running', updated_at = ?
    WHERE id = ? AND status = 'queued' AND ${NO_ACTIVE_INCREMENTAL('rescan_queue')}`;

  function tryClaimRow(id, now) {
    const changed = run(claimRowSql, now, id);
    return changed.changes ? one('SELECT * FROM rescan_queue WHERE id = ?', id) ?? null : null;
  }

  function scanPage(cursor, eligible, now, pageSize) {
    cursor.bucket ??= 1;
    cursor.afterId ??= 0;
    cursor.hasMore = false;
    let remaining = pageSize;

    if (cursor.bucket === 1) {
      const page = all(selectedBucketSql, cursor.afterId, remaining);
      for (const candidate of page) {
        cursor.afterId = candidate.id;
        if (cursor.skipIds?.has(candidate.id)) continue;
        if (eligible(candidate)) {
          const claimed = tryClaimRow(candidate.id, now);
          if (claimed) return claimed;
        }
      }
      if (page.length === remaining) {
        cursor.hasMore = true;
        return null;
      }
      if (cursor.onlySelected) return null;
      cursor.bucket = 0;
      cursor.afterId = cursor.unselectedAfterId ?? 0;
      remaining -= page.length;
      if (remaining <= 0) {
        cursor.hasMore = true;
        return null;
      }
    }

    const page = all(unselectedBucketSql, cursor.afterId, remaining);
    for (const candidate of page) {
      cursor.afterId = candidate.id;
      cursor.unselectedAfterId = candidate.id;
      if (eligible(candidate)) {
        const claimed = tryClaimRow(candidate.id, now);
        if (claimed) return claimed;
      }
    }
    if (page.length === remaining) cursor.hasMore = true;
    return null;
  }

  return {
    recordRescanExecution(rescanId, roundId) {
      run('INSERT OR IGNORE INTO rescan_execution_round (rescan_id, round_id) VALUES (?, ?)', rescanId, roundId);
    },
    findPendingRescanTask(rescanId) {
      return one(
        `SELECT t.* FROM rescan_execution_round rer
         JOIN crawl_task t ON t.round_id = rer.round_id
         WHERE rer.rescan_id = ? AND t.status = 'queued'
         ORDER BY t.id DESC LIMIT 1`,
        rescanId,
      ) ?? null;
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

    // 候选扫描与 eligible 回调在事务外分页执行，仅对命中的单行执行原子条件 UPDATE，
    // 避免大队列扫描长时间持有 BEGIN IMMEDIATE 写锁并支持按页让出事件循环。
    claimNextRescan(artistId, { eligible = null, now = Date.now(), cursor = null, pageSize = DEFAULT_CLAIM_PAGE_SIZE } = {}) {
      if (artistId != null) {
        for (const candidate of all(artistSql, artistId)) {
          if (eligible && !eligible(candidate)) continue;
          const claimed = tryClaimRow(candidate.id, now);
          if (claimed) return claimed;
        }
        return null;
      }
      if (!eligible) {
        const chosen = one(selectedBucketSql, 0, 1) ?? one(unselectedBucketSql, 0, 1) ?? null;
        return chosen ? tryClaimRow(chosen.id, now) : null;
      }
      if (cursor) return scanPage(cursor, eligible, now, pageSize);
      const localCursor = { bucket: 1, afterId: 0, unselectedAfterId: 0, hasMore: false };
      for (;;) {
        const claimed = scanPage(localCursor, eligible, now, pageSize);
        if (claimed || !localCursor.hasMore) return claimed;
      }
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
