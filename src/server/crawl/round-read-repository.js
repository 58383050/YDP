// B05 M5 抓取轮次读面（§5.1：relatedRoundOf／roundSettledOf／合格补回三条件的唯一数据源）。
// 只回答一个问题：轮次的关联、结算与更早轮范围。作品归属归 artist-of-work-repository.js——
// 移走本模块，归属读面不受影响。
// 出料一律是跨域公开投影（camelCase）：调用方不得读 crawl_round 存储列名。
export function createRoundReadRepository({ one, all }) {
  return {
    // 330/342：只读该轮画师的登记作品。存在多个同源映射时不猜本次检查的是哪个 ID。
    artistRoundWorks(roundId, artistId) {
      return all(
        `SELECT w.work_id AS workId, w.source, w.created_at AS ts, w.release_state AS status,
                w.settlement, CASE WHEN COUNT(s.id)=1 THEN MIN(s.source_pid) END AS sourcePid
           FROM crawl_work w LEFT JOIN work_source s ON s.work_id=w.work_id AND s.source=w.source
          WHERE w.round_id=? AND w.artist_id=? GROUP BY w.id ORDER BY w.id`,
        roundId, artistId,
      );
    },
    // 轮次公开投影（跨域唯一读取面）：只给轮次身份与开始时刻，存储列名不外泄。
    roundFacts(roundId) {
      const row = one('SELECT kind, started_at FROM crawl_round WHERE id = ?', roundId);
      return row == null ? null : { kind: row.kind, startedAt: row.started_at };
    },
    // 任务行 id 单调即登记序：该画师最新登记任务行所属抓取轮＝当前登记活动范围。
    latestTaskRoundForArtist(artistId) {
      const row = one(
        'SELECT round_id FROM crawl_task WHERE artist_id = ? ORDER BY id DESC LIMIT 1',
        artistId,
      );
      return row?.round_id ?? null;
    },
    // 该轮该画师未定任务数（任务行三态同样未定，与 closeIfIdle 同口径）。
    countUnsettledTasksForArtist(roundId, artistId) {
      return one(
        `SELECT COUNT(*) AS n FROM crawl_task
          WHERE round_id = ? AND artist_id = ? AND status IN ('queued', 'running', 'yielding', 'failed_retryable')`,
        roundId, artistId,
      )?.n ?? 0;
    },
    // 问题：旧抓取轮（如被 excludeRescans 排除的旧全量重扫）残留永不重试的 failed_retryable 任务时，会永久卡死历史相似轮结算；
    // 新增仅统计在途三态（queued/running/yielding）的读面，供判断已被更新抓取轮取代的旧轮是否已无活跃抓取。
    countActiveTasksForArtist(roundId, artistId) {
      return one(
        `SELECT COUNT(*) AS n FROM crawl_task
          WHERE round_id = ? AND artist_id = ? AND status IN ('queued', 'running', 'yielding')`,
        roundId, artistId,
      )?.n ?? 0;
    },
    // 同一轮别的画师可能仍有待发布作品：本画师相似轮能否完成只认本画师的待发布行。
    countPendingWorksForArtist(roundId, artistId) {
      return one(
        `SELECT COUNT(*) AS n FROM crawl_work
          WHERE round_id = ? AND artist_id = ? AND release_state IN ('candidate', 'gate_pending')`,
        roundId, artistId,
      )?.n ?? 0;
    },
    hasUnsettledRescanForArtistRound(artistId, roundId) {
      const row = one(
        `SELECT 1 FROM rescan_queue q
           LEFT JOIN rescan_execution_round x ON x.rescan_id = q.id
          WHERE q.artist_id = ? AND (q.origin_round_id = ? OR x.round_id = ?)
            AND q.status IN ('queued', 'running', 'failed_retryable') LIMIT 1`,
        artistId, roundId, roundId,
      );
      return row != null;
    },
    // 合格补回判定的更早轮集合：该画师有任务登记且开始早于给定时点（不含当前发布轮）。
    recoveryRoundsForArtist(artistId, { beforeStartedAt }) {
      return all(
        `SELECT id FROM crawl_round r
          WHERE r.started_at < ? AND EXISTS (
            SELECT 1 FROM crawl_task t WHERE t.round_id = r.id AND t.artist_id = ?
          ) ORDER BY r.started_at ASC, r.id ASC`,
        beforeStartedAt, artistId,
      ).map((row) => ({ id: row.id }));
    },
    workAttemptedInRound({ roundId, workId, source }) {
      return one(
        'SELECT 1 FROM crawl_work WHERE round_id = ? AND work_id = ? AND source = ? LIMIT 1',
        roundId, workId, source,
      ) != null;
    },
    workReleasedInRound({ roundId, workId, source }) {
      return one(
        `SELECT 1 FROM crawl_work WHERE round_id = ? AND work_id = ? AND source = ?
          AND release_state IN ('released', 'partial_released') LIMIT 1`,
        roundId, workId, source,
      ) != null;
    },
  };
}
