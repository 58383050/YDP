// 010 迁移表（crawl_round / crawl_task / crawl_task_event / crawl_work / rescan_queue /
// crawl_round_stat）与 013 迁移表（port_observation，M3）的唯一写者（方案 §3.2-1、§4）。
// 域内模块经本文件读写，跨域只读走导出的查询函数。
// 011 的 log_entry 不归本文件（唯一写者＝logs/journal.js）。
import { createFirstFullState } from '../identity/first-full.js';
import { createStatements } from '../db/statements.js';
import { enqueueWrite, withTransaction } from '../db.js';
import { createTaskEventRepository } from './task-event-repository.js';
import { createParticipation } from './participation.js';
import { createArtistOfWorkRepository } from './artist-of-work-repository.js';
import { createRoundReadRepository } from './round-read-repository.js';
import { createRescanRepository } from './rescan-repository.js';
import { createNewSiteRepository } from './new-site-repository.js';

const ACTIVE_TASK_STATES = "('queued', 'running', 'yielding')";
const PENDING_WORK_STATES = "('candidate', 'gate_pending')";
// CLOSING-27 F-03：未定任务状态集合的唯一声明（轮次关闭与画师发布判定共用）。
const UNSETTLED_TASK_STATES = ['queued', 'running', 'yielding', 'failed_retryable'];
const stateList = (states) => `(${states.map((state) => `'${state}'`).join(', ')})`;
const UNSETTLED_TASK_STATES_SQL = stateList(UNSETTLED_TASK_STATES);
// CLOSING-27 F-02/F-04：画师发布阻断态。进行中/让位/待重试一律阻断；queued 分两种——
// 启动登记为已完成画师新建、尚未开始扫描的排队任务不撤销既有完成事实（GM-144），
// 而中断恢复或失败回队的排队任务已收到执行进度（游标已持久化）或已落任务事件，
// 其扫描未完成，必须阻断发布（GM-324 扫描期间仅存候选）。
const ARTIST_PUBLISH_BLOCKING_SQL = `(
  u.status IN ${stateList(UNSETTLED_TASK_STATES.filter((state) => state !== 'queued'))}
  OR (u.status = 'queued' AND (
    u.progress_json IS NOT NULL
    OR EXISTS (SELECT 1 FROM crawl_task_event e WHERE e.task_id = u.id)
  ))
)`;

export function createCrawlRepository(db) {
  const { one, all, run } = createStatements(db);

  return {
    ...createFirstFullState(db),
    enqueueWrite: (fn) => enqueueWrite(db, fn),
    transaction: (fn) => withTransaction(db, fn),
    ...createRescanRepository({ db, one, all, run }),

    // 015 crawl_participation（341—347/362—364/383）：按表边界独立成模块，读面仍合并在本对象。
    ...createParticipation(db),

    // ---- crawl_round（207/248/614：批次身份与轮次状态机）----
    createRound({ batchId, kind, startedAt }) {
      const info = run(
        'INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES (?, ?, ?, ?)',
        batchId, kind, 'open', startedAt,
      );
      return this.getRound(Number(info.lastInsertRowid));
    },
    // 248：进程启动时存在未关闭的增量轮 → 复用其 batch_id 续跑，不新建。
    findResumableIncrementalRound() {
      return one(
        "SELECT * FROM crawl_round WHERE kind = 'incremental' AND status != 'closed' ORDER BY id DESC LIMIT 1",
      ) ?? null;
    },
    getRound(id) {
      return one('SELECT * FROM crawl_round WHERE id = ?', id) ?? null;
    },
    setRoundStatus(id, status, { endedAt = null } = {}) {
      run('UPDATE crawl_round SET status = ?, ended_at = ? WHERE id = ?', status, endedAt, id);
    },
    // 623/639 分派输入：该画师进行中任务所在的活动轮次（按 kind 限定）。
    findActiveRoundForArtist(artistId, kinds) {
      const marks = kinds.map(() => '?').join(', ');
      return one(
        `SELECT r.* FROM crawl_round r JOIN crawl_task t ON t.round_id = r.id
          WHERE t.artist_id = ? AND t.status IN ${ACTIVE_TASK_STATES}
            AND r.status != 'closed' AND r.kind IN (${marks})
          ORDER BY r.id DESC LIMIT 1`,
        artistId, ...kinds,
      ) ?? null;
    },
    // 636 扫描完毕判定输入：该轮已无未定任务（进行中/排队/让位/可重试皆无）。
    // 638 轮次关闭前置复用同一判定（rounds.closeIfIdle）——「轮能否关闭」只有一个口径。
    roundHasUnsettledTasks(roundId) {
      return one(
        `SELECT EXISTS(SELECT 1 FROM crawl_task
          WHERE round_id = ? AND status IN ${UNSETTLED_TASK_STATES_SQL}) AS n`,
        roundId,
      ).n > 0;
    },
    // CLOSING-27：该画师本轮已持久化扫描是否完成且可发布——须有 done 任务，
    // 且无未完成扫描的任务（阻断口径唯一见 ARTIST_PUBLISH_BLOCKING_SQL）。
    // 启动补发与任务收尾共用本函数判定，不另写第二份资格谓词（F-05）。
    artistScanComplete(roundId, artistId) {
      return one(
        `SELECT EXISTS(
          SELECT 1 FROM crawl_task d
          WHERE d.round_id = ? AND d.artist_id = ? AND d.status = 'done'
        ) AND NOT EXISTS(
          SELECT 1 FROM crawl_task u
          WHERE u.round_id = ? AND u.artist_id = ? AND ${ARTIST_PUBLISH_BLOCKING_SQL}
        ) AS complete`,
        roundId, artistId, roundId, artistId,
      ).complete === 1;
    },
    listPublishableRounds(artistId) {
      if (artistId === undefined) return all(
        `SELECT id FROM crawl_round r WHERE status = 'settling' AND NOT EXISTS (
          SELECT 1 FROM crawl_work w WHERE w.round_id = r.id AND w.release_state IN ${PENDING_WORK_STATES})`,
      );
      return all(
        `SELECT DISTINCT t.round_id AS id FROM crawl_task t JOIN crawl_round r ON r.id = t.round_id
          WHERE t.artist_id = ? AND r.status != 'closed' AND EXISTS (
            SELECT 1 FROM crawl_work w WHERE w.round_id = t.round_id
              AND w.artist_id = t.artist_id AND w.release_state = 'gate_pending')`,
        artistId,
      );
    },
    listPublishableRoundsForWorks(workIds) {
      const ids = [...workIds];
      if (!ids.length) return [];
      const marks = ids.map(() => '?').join(',');
      return all(
        `SELECT DISTINCT w.round_id AS id, w.artist_id FROM crawl_work w
          JOIN crawl_round r ON r.id = w.round_id
          WHERE w.work_id IN (${marks}) AND w.release_state = 'gate_pending' AND r.status != 'closed'
          ORDER BY w.round_id, w.artist_id`,
        ...ids,
      );
    },
    workArtistId(workId) {
      return one('SELECT artist_id FROM crawl_work WHERE work_id = ? LIMIT 1', workId)?.artist_id ?? null;
    },
    listActiveRounds({ recovery = false } = {}) {
      if (recovery) return all(
        `SELECT r.id, w.artist_id FROM crawl_round r
           CROSS JOIN crawl_work w ON w.round_id = r.id
          WHERE r.status != 'closed' AND w.release_state IN ${PENDING_WORK_STATES}
          UNION
         SELECT r.id, MIN(t.artist_id) FROM crawl_round r JOIN crawl_task t ON t.round_id = r.id
          WHERE r.status IN ('running','open') AND t.status = 'done'
            AND NOT EXISTS (SELECT 1 FROM crawl_work w WHERE w.round_id = r.id AND w.release_state IN ${PENDING_WORK_STATES})
          GROUP BY r.id`);
      return all(`SELECT DISTINCT r.id, t.artist_id FROM crawl_task t
        JOIN crawl_round r ON r.id = t.round_id
        WHERE r.status != 'closed' ORDER BY r.id, t.artist_id`);
    },
    hasRunningWork() {
      return one(`SELECT EXISTS(SELECT 1 FROM crawl_task WHERE status = 'running')
        OR EXISTS(SELECT 1 FROM rescan_queue WHERE status = 'running') AS busy`).busy === 1;
    },
    // 638：旧轮有失败残留（待发布/候选未清）时不关闭——不谎报整轮完成。
    countPendingWorks(roundId) {
      return one(
        `SELECT COUNT(*) AS n FROM crawl_work WHERE round_id = ? AND release_state IN ${PENDING_WORK_STATES}`,
        roundId,
      ).n;
    },
    // 248/435 批次口径：同 batch_id 的全部轮次（批次去重累计的范围＝一个可靠身份批次）。
    listRoundsByBatch(batchId) {
      return all('SELECT * FROM crawl_round WHERE batch_id = ? ORDER BY id', batchId);
    },
    // 248/435：批次范围内全部登记行（批次去重累计的原始集合）。
    listWorksByBatch(batchId) {
      return all(
        `SELECT w.* FROM crawl_work w JOIN crawl_round r ON r.id = w.round_id
          WHERE r.batch_id = ? ORDER BY w.id`,
        batchId,
      );
    },

    // ---- crawl_task（131/132、SUP-05、619/621）----
    createTask({ roundId, artistId, tier, scope, now }) {
      const info = run(
        `INSERT INTO crawl_task (round_id, artist_id, tier, scope, status, created_at, updated_at)
          VALUES (?, ?, ?, ?, 'queued', ?, ?)`,
        roundId, artistId, tier, scope, now, now,
      );
      return this.getTask(Number(info.lastInsertRowid));
    },
    getTask(id) {
      return one('SELECT * FROM crawl_task WHERE id = ?', id) ?? null;
    },
    // 619：抓取任务正在进行时重复触发不新建同任务。
    findActiveTaskByArtist(artistId, roundId = null) {
      return one(
        `SELECT * FROM crawl_task WHERE artist_id = ? AND (? IS NULL OR round_id = ?)
          AND (status IN ${ACTIVE_TASK_STATES} OR (round_id = ? AND status = 'failed_retryable'))
          ORDER BY id LIMIT 1`,
        artistId, roundId, roundId, roundId,
      ) ?? null;
    },
    requeueInterrupted(now) {
      run("UPDATE crawl_task SET status='queued', updated_at=? WHERE status IN ('running','yielding')", now);
    },
    queuedPriorities(selected, boundaryTier) {
      const statuses = boundaryTier ? `status='queued'` : `status IN ('queued','yielding')`;
      const query = `SELECT id, artist_id, tier, progress_json FROM crawl_task WHERE ${statuses}`;
      if (!selected) return all(`${query} ORDER BY id`);
      const chosen = `artist_id IN (SELECT value FROM json_each(?))`;
      const ids = JSON.stringify([...selected]);
      return boundaryTier
        ? all(`${query} AND (tier < ? OR ${chosen}) ORDER BY id`, boundaryTier, ids)
        : all(`${query} AND (tier = 1) != (${chosen}) ORDER BY id`, ids);
    },
    claimPage(tier, after, limit) {
      return all(`SELECT id, artist_id, tier, scope, progress_json FROM crawl_task
        WHERE id > ? AND tier = ? AND status IN ('queued','yielding')
          AND NOT EXISTS (SELECT 1 FROM crawl_round r WHERE r.id = crawl_task.round_id AND r.kind = 'full-rescan')
        ORDER BY id LIMIT ?`, after, tier, limit);
    },
    listTasksByStatus(statuses, { excludeRescans = false } = {}) {
      const marks = statuses.map(() => '?').join(', ');
      const filter = excludeRescans
        ? "AND NOT EXISTS (SELECT 1 FROM crawl_round r WHERE r.id = crawl_task.round_id AND r.kind = 'full-rescan') AND NOT EXISTS (SELECT 1 FROM rescan_execution_round rer WHERE rer.round_id = crawl_task.round_id)"
        : '';
      return all(`SELECT * FROM crawl_task WHERE status IN (${marks}) ${filter} ORDER BY id`, ...statuses);
    },
    listStaleRunningTasks(cutoffTs) {
      return all("SELECT * FROM crawl_task WHERE status = 'running' AND updated_at <= ? ORDER BY id", cutoffTs);
    },
    touchTask(id, now) {
      run("UPDATE crawl_task SET updated_at = ? WHERE id = ? AND status = 'running'", now, id);
    },
    // 131/132/260 默认任务清单 + 259 页事实时序：按任务列举全部任务，不按状态全集枚举
    // （status 全集只在 010_crawl.sql 的 CHECK 约束一处维护，第 5 项单一表示）。
    listTasksByRound(roundId) {
      return all('SELECT * FROM crawl_task WHERE round_id = ? ORDER BY id', roundId);
    },
    listTasksForArtistInRound(roundId, artistId) {
      return all('SELECT * FROM crawl_task WHERE round_id = ? AND artist_id = ? ORDER BY id', roundId, artistId);
    },

    listAllTasks() {
      return all('SELECT * FROM crawl_task ORDER BY id');
    },
    // 134 调度异常计数输入：按状态分组的任务数（runtime 视图只读消费）。
    countTasksByStatus(statuses) {
      const marks = statuses.map(() => '?').join(', ');
      const rows = all(
        `SELECT status, COUNT(*) AS n FROM crawl_task WHERE status IN (${marks}) GROUP BY status`,
        ...statuses,
      );
      const out = {};
      for (const s of statuses) out[s] = 0;
      for (const row of rows) out[row.status] = row.n;
      return out;
    },
    // 226(2) 频率异常证据前提（「实际有可处理抓取工作」）的可读判定输入。
    countActiveCrawlTasks() {
      return one(`SELECT COUNT(*) AS n FROM crawl_task WHERE status IN ${ACTIVE_TASK_STATES}`).n;
    },
    updateTask(id, { status, scope, tier, progressJson, failCount, updatedAt }) {
      const fields = [];
      const args = [];
      if (status != null) { fields.push('status = ?'); args.push(status); }
      if (scope != null) { fields.push('scope = ?'); args.push(scope); }
      if (tier != null) { fields.push('tier = ?'); args.push(tier); }
      if (progressJson !== undefined) { fields.push('progress_json = ?'); args.push(progressJson); }
      if (failCount != null) { fields.push('fail_count = ?'); args.push(failCount); }
      if (updatedAt != null) { fields.push('updated_at = ?'); args.push(updatedAt); }
      if (!fields.length) return this.getTask(id);
      args.push(id);
      run(`UPDATE crawl_task SET ${fields.join(', ')} WHERE id = ?`, ...args);
      return this.getTask(id);
    },
    // ---- crawl_task_event（按功能边界拆入 task-event-repository.js，组合进本读面）----
    ...createTaskEventRepository({ one, all, run, inTransaction: () => db.isTransaction }),

    // ---- crawl_work（136—142/636—639：候选与发布集合）----
    ...createNewSiteRepository({ one, all }),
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
        return all(
          `SELECT w.round_id, w.work_id, w.artist_id, w.source, w.initial_site, w.released_at
           FROM crawl_round r CROSS JOIN crawl_work w ON w.round_id = r.id
           WHERE w.release_state IN (${marks}) ${artist.length ? 'AND w.artist_id = ?' : ''} ${sourceClause}
           ORDER BY r.id, w.id`, ...states, ...artist, ...sourceArgs,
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
    listRoundIds() {
      return all('SELECT id FROM crawl_round ORDER BY id').map((r) => r.id);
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

    // ---- crawl_round_stat（207/244/249：轮次历史快照，只追加不改写）----
    appendRoundStat({ roundId, snapshot, now }) {
      const info = run(
        'INSERT INTO crawl_round_stat (round_id, taken_at, snapshot_json) VALUES (?, ?, ?)',
        roundId, now, JSON.stringify(snapshot),
      );
      return Number(info.lastInsertRowid);
    },
    // 207 历史读面：每轮快照独立保留（不追溯改写——无任何 UPDATE/DELETE 路径）。
    listRoundStats(roundId) {
      return all('SELECT * FROM crawl_round_stat WHERE round_id = ? ORDER BY id', roundId).map((row) => ({
        ...row,
        snapshot: JSON.parse(row.snapshot_json),
      }));
    },
    // ---- M5 跨域只读面：作品归属与轮次查询按功能边界分属两个模块，各自只回答一个问题 ----
    ...createArtistOfWorkRepository({ one }),
    ...createRoundReadRepository({ one, all }),
  };
}
