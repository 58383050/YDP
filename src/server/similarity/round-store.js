// B05 M5 相似域轮次持久化（similarity_round＋similarity_round_page 的唯一写者）。
// 只回答一个问题：轮次身份与页成员——开轮、补页、running 读、扩页、完成序登记。
// 簇在 cluster-store，页对事实在 pair-store；跨两店的原子提交只在 commit.js。

import { withTransaction } from '../db.js';
import { clusterKey } from './cluster.js';

export function createRoundStore(db, { clock = Date.now } = {}) {
  const one = (sql, ...args) => db.prepare(sql).get(...args);
  const all = (sql, ...args) => db.prepare(sql).all(...args);
  const run = (sql, ...args) => db.prepare(sql).run(...args);

  function pageRowOf(page) {
    return { workId: page.workId, pageKey: page.pageKey ?? null };
  }

  // 推进的权威读：轮状态与当前页集在同一事务里读出（调用方不得沿用入口快照）。
  function runningRoundOf(roundId) {
    const row = one('SELECT id, artist_id, status FROM similarity_round WHERE id = ?', roundId);
    return row && row.status === 'running' ? { roundId: row.id, artistId: row.artist_id } : null;
  }

  function qualifiedNewOf(roundId, page) {
    const row = one(
      `SELECT 1 FROM similarity_round_page p
        JOIN similarity_round r ON r.id = p.round_id
        WHERE p.work_id = ? AND p.page_key IS ? AND p.round_id != ? LIMIT 1`,
      page.workId, page.pageKey ?? null, roundId,
    );
    return row ? 0 : 1;
  }

  function insertMissingPages(roundId, pages) {
    for (const page of pages) {
      const row = pageRowOf(page);
      const existing = one(
        'SELECT 1 FROM similarity_round_page WHERE round_id = ? AND work_id = ? AND page_key IS ?',
        roundId, row.workId, row.pageKey,
      );
      if (existing) continue;
      run(
        'INSERT INTO similarity_round_page (round_id, work_id, page_key, qualified_new) VALUES (?, ?, ?, ?)',
        roundId, row.workId, row.pageKey, qualifiedNewOf(roundId, row),
      );
    }
  }

  function roundRowOf(row) {
    return {
      roundId: row.id,
      artistId: row.artist_id,
      status: row.status,
      completedAt: row.completed_at,
      completedSeq: row.completed_seq,
      reordered: row.reordered === 1,
    };
  }

  function listRoundPages(roundId) {
    return all('SELECT work_id AS workId, page_key AS pageKey, qualified_new AS qualifiedNew FROM similarity_round_page WHERE round_id = ?', roundId);
  }

  return {
    runningRoundOf,

    startRound(input) {
      const { artistId, relatedRoundId = null, reuseCompleted = false } = input;
      return withTransaction(db, () => {
        const existing = one(
          'SELECT * FROM similarity_round WHERE artist_id = ? AND related_round_id IS ? AND status = \'running\'',
          artistId, relatedRoundId,
        );
        if (existing) return { roundId: existing.id, status: existing.status, reused: true };
        const completed = reuseCompleted && one(
          `SELECT id FROM similarity_round
            WHERE artist_id = ? AND status = 'completed'
            ORDER BY completed_seq DESC LIMIT 1`,
          artistId,
        );
        if (completed) {
          const { admittedPages = input.cards } = input;
          // Unknown admission cannot invalidate a completed round. Recheck when page facts arrive.
          if (admittedPages === null) return { roundId: completed.id, status: 'completed', reused: true };
          const currentPages = new Set(admittedPages.map(clusterKey));
          const completedPages = listRoundPages(completed.id);
          if (currentPages.size === completedPages.length &&
              completedPages.every((page) => currentPages.has(clusterKey(page)))) {
            return { roundId: completed.id, status: 'completed', reused: true };
          }
        }
        const info = run(
          'INSERT INTO similarity_round (artist_id, status, related_round_id, created_at) VALUES (?, \'running\', ?, ?)',
          artistId, relatedRoundId, clock(),
        );
        const roundId = Number(info.lastInsertRowid);
        insertMissingPages(roundId, input.cards);
        return { roundId, status: 'running', reused: false };
      });
    },

    // R2-B02：推进前的事务内条件读（running 且当前页集）；已完成轮返回 null。
    readRunningRound({ roundId, statusOnly }) {
      if (statusOnly) return runningRoundOf(roundId);
      return withTransaction(db, () => {
        const row = runningRoundOf(roundId);
        if (!row) return null;
        const round = one('SELECT related_round_id AS relatedRoundId FROM similarity_round WHERE id = ?', roundId);
        return {
          roundId: row.roundId,
          artistId: row.artistId,
          relatedRoundId: round?.relatedRoundId ?? null,
          pages: listRoundPages(roundId),
        };
      });
    },

    // 扩页同样以 running 为条件：陈旧入口不得给已完成轮追加页。
    expandRunningRound({ roundId, pages }) {
      return withTransaction(db, () => {
        if (!runningRoundOf(roundId)) return null;
        insertMissingPages(roundId, pages);
        return listRoundPages(roundId);
      });
    },

    getRoundById({ roundId, artistId }) {
      const row = one('SELECT * FROM similarity_round WHERE id = ? AND artist_id = ?', roundId, artistId);
      return row ? roundRowOf(row) : null;
    },

    getLatestRound(artistId) {
      const row = one('SELECT * FROM similarity_round WHERE artist_id = ? ORDER BY id DESC LIMIT 1', artistId);
      return row ? roundRowOf(row) : null;
    },

    getLatestCompletedRound(artistId) {
      const row = one(
        'SELECT * FROM similarity_round WHERE artist_id = ? AND status = \'completed\' ORDER BY completed_seq DESC LIMIT 1',
        artistId,
      );
      if (!row) return null;
      return { roundId: row.id, completedAt: row.completed_at, completedSeq: row.completed_seq };
    },

    listCompletedRoundsAfter(artistId, { afterCompletedSeq = null, limit = 20 } = {}) {
      const max = one('SELECT MAX(completed_seq) AS max FROM similarity_round WHERE artist_id = ?', artistId)?.max ?? null;
      const rows = afterCompletedSeq == null
        ? []
        : all(
            `SELECT * FROM similarity_round WHERE artist_id = ? AND status = 'completed' AND completed_seq > ?
              ORDER BY completed_seq ASC LIMIT ?`,
            artistId, afterCompletedSeq, limit,
          );
      return {
        rounds: rows.map(roundRowOf),
        nextCompletedSeq: rows.length ? rows[rows.length - 1].completed_seq : max ?? afterCompletedSeq ?? 0,
      };
    },

    listRoundPages,

    // 推进范围的唯一读面：持久层的 running 轮；可按画师、抓取轮限定，不按勾选过滤。
    listRunningRounds({ artistId, crawlRoundId } = {}) {
      const scope = [];
      const args = [];
      if (artistId !== undefined) {
        scope.push('AND artist_id = ?');
        args.push(artistId);
      }
      if (crawlRoundId !== undefined) {
        scope.push('AND related_round_id IS ?');
        args.push(crawlRoundId);
      }
      return all(
        `SELECT id, artist_id AS artistId, related_round_id AS relatedRoundId
           FROM similarity_round WHERE status = 'running' ${scope.join(' ')}
           ORDER BY artist_id IN artist_selection DESC, id`,
        ...args,
      );
    },

    // 完成是持久层的一次条件迁移：只有 running → completed 那次写入生效，返回是否生效。
    // 同一轮的后到者受影响 0 行——completed_seq 不推进、完成事实不被覆写（GM-301/320）。
    markCompleted({ roundId, reordered = false }) {
      const max = one('SELECT MAX(completed_seq) AS max FROM similarity_round')?.max ?? 0;
      const info = run(
        `UPDATE similarity_round SET status = 'completed', completed_at = ?, completed_seq = ?, reordered = ?
          WHERE id = ? AND status = 'running'`,
        clock(), max + 1, reordered ? 1 : 0, roundId,
      );
      return Number(info.changes) > 0;
    },
  };
}
