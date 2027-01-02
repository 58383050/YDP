// crawl_work 表读写边界（从 crawl/repository.js 按表职责拆出，保持唯一写者与既有读面不变）。
export const PENDING_WORK_STATES = "('candidate', 'gate_pending')";

export function createCrawlWorkRepository({ one, all, run }) {
  return {
    workArtistId(workId) {
      return one('SELECT artist_id FROM crawl_work WHERE work_id = ? LIMIT 1', workId)?.artist_id ?? null;
    },
    // 638：旧轮有失败残留（待发布/候选未清）时不关闭——不谎报整轮完成。
    countPendingWorks(roundId) {
      return one(
        `SELECT COUNT(*) AS n FROM crawl_work WHERE round_id = ? AND release_state IN ${PENDING_WORK_STATES}`,
        roundId,
      ).n;
    },
    // 248/435：批次范围内全部登记行（批次去重累计的原始集合）。
    listWorksByBatch(batchId) {
      return all(
        `SELECT w.* FROM crawl_work w JOIN crawl_round r ON r.id = w.round_id
          WHERE r.batch_id = ? ORDER BY w.id`,
        batchId,
      );
    },
    // 同轮同源同作品唯一（UNIQUE 约束）：重复发现返回既有行，不重复登记。
    recordWork({ roundId, source, workId, artistId, releaseState, now, initialSite = false }) {
      const existing = one(
        'SELECT * FROM crawl_work WHERE round_id = ? AND source = ? AND work_id = ?',
        roundId, source, workId,
      );
      if (existing) return existing;
      const info = run(
        `INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, initial_site)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
        roundId, source, workId, artistId, releaseState, now, initialSite ? 1 : 0,
      );
      return this.getWork(Number(info.lastInsertRowid));
    },
    getWork(id) {
      return one('SELECT * FROM crawl_work WHERE id = ?', id) ?? null;
    },
    listWorksByState(roundId, states, artistId, sources) {
      const marks = states.map(() => '?').join(', ');
      const artist = artistId === undefined ? [] : [artistId];
      const sourceList = Array.isArray(sources) && sources.length > 0 ? sources : null;
      const sourceClause = sourceList ? `AND ${roundId === null ? 'w.' : ''}source IN (${sourceList.map(() => '?').join(', ')})` : '';
      const sourceArgs = sourceList ?? [];
      if (roundId === null) {
        // 问题：指定 artistId 时 CROSS JOIN crawl_round 会扫全量轮次表（>100ms）；改常规 JOIN 命中 idx_crawl_work_artist_release。
        const from = artist.length
          ? 'crawl_work w JOIN crawl_round r ON r.id = w.round_id'
          : 'crawl_round r CROSS JOIN crawl_work w ON w.round_id = r.id';
        return all(
          `SELECT w.round_id, w.work_id, w.artist_id, w.source, w.initial_site, w.released_at
           FROM ${from} WHERE w.release_state IN (${marks}) ${artist.length ? 'AND w.artist_id = ?' : ''} ${sourceClause}
           ORDER BY ${artist.length ? 'w.round_id' : 'r.id'}, w.id`, ...states, ...artist, ...sourceArgs,
        );
      }
      return all(
        `SELECT * FROM crawl_work WHERE round_id = ? AND release_state IN (${marks})
          ${artist.length ? 'AND artist_id = ?' : ''} ${sourceClause} ORDER BY id`, roundId, ...states, ...artist, ...sourceArgs,
      );
    },
    // 197/198/199/200 本轮检查记录＝本轮登记的全部 crawl_work 行（检查与登记的唯一可测面）。
    listWorksByRound(roundId) {
      return all('SELECT * FROM crawl_work WHERE round_id = ? ORDER BY id', roundId);
    },
    // 210/259 时序读面：只取已结算行（pending_settle 行不入汇总——counters 唯一过滤口径）。
    listSettledWorks(roundId) {
      return all("SELECT * FROM crawl_work WHERE round_id = ? AND settlement = 'settled' ORDER BY id", roundId);
    },
    // 198/200/259-3 先前已登记集合：同一 (source, work_id) 在更早轮次（跨批次含在内）出现过。
    // 轮次 id 序＝创建序（先旧后新），故「更早」＝round_id 更小。
    listPriorRecordedKeys(roundId) {
      return all(
        `SELECT cur.source, cur.work_id FROM crawl_work cur
          WHERE cur.round_id = ? AND EXISTS (
            SELECT 1 FROM crawl_work w WHERE w.work_id = cur.work_id AND w.source = cur.source AND w.round_id < ?
          )`,
        roundId, roundId,
      );
    },
    // 248/259-3 批次内先前已登记（批次起点之前更早的真实收录）：同 (source, work_id)
    // 出现在本批次之外的、且轮次先于本批次起点（轮次 id 序＝创建序）。批次身份以 batch_id
    // 为准（不按时间猜）；「先前」以批次首轮 id 为界——后续批次的登记不算本批先前。
    listPriorRecordedKeysOutsideBatch(roundId, batchId) {
      return all(
        `SELECT DISTINCT w.source, w.work_id FROM crawl_work w
          JOIN crawl_round r ON r.id = w.round_id
          WHERE r.batch_id != ? AND w.round_id < (SELECT MIN(id) FROM crawl_round WHERE batch_id = ?)
            AND EXISTS (
            SELECT 1 FROM crawl_work cur JOIN crawl_round cr ON cr.id = cur.round_id
            WHERE cur.round_id = ? AND cr.batch_id = ?
              AND cur.source = w.source AND cur.work_id = w.work_id
          )`,
        batchId, batchId, roundId, batchId,
      );
    },
    promoteCandidates(roundId, artistId, sources) {
      const artist = artistId === undefined ? [] : [artistId];
      run(`UPDATE crawl_work SET release_state = 'gate_pending'
        WHERE round_id = ? AND release_state = 'candidate'
        ${artist.length ? 'AND artist_id = ?' : ''}
        ${sources?.length ? 'AND source IN (SELECT value FROM json_each(?))' : ''}`,
        roundId, ...artist, ...(sources?.length ? [JSON.stringify(sources)] : []));
    },
    releaseWorks(ids, state, now) {
      run(`UPDATE crawl_work SET release_state = ?, released_at = COALESCE(released_at, ?)
        WHERE id IN (SELECT value FROM json_each(?))`, state, now, JSON.stringify(ids));
    },
    setWorkReleaseState(id, releaseState, releasedAt) {
      this.releaseWorks([id], releaseState, releasedAt ?? null);
    },
    // 259 唯一结算翻转位：轮次可信终止（rounds.closeIfIdle 唯一调用链）→ 全部待结算行置 settled。
    // 无逐行写入口（结算以轮次为唯一粒度，210/259 的「本轮处理结束」）；reopen 无写者（M2）。
    settleRoundWorks(roundId) {
      run("UPDATE crawl_work SET settlement = 'settled' WHERE round_id = ? AND settlement = 'pending_settle'", roundId);
    },
  };
}
