// 010 迁移五表（crawl_round / crawl_task / crawl_task_event / crawl_work / rescan_queue）
// 的唯一写者（方案 §3.2-1、§4）。域内模块（rounds/scheduler/gates/queue/engine/routes）一律经
// 本文件读写，不各自持 SQL 写路径；跨域只读走本文件导出的查询函数。
import { withTransaction } from '../db.js';

const ACTIVE_TASK_STATES = "('queued', 'running', 'yielding')";
const PENDING_WORK_STATES = "('candidate', 'gate_pending')";

export function createCrawlRepository(db) {
  const one = (sql, ...args) => db.prepare(sql).get(...args);
  const all = (sql, ...args) => db.prepare(sql).all(...args);
  const run = (sql, ...args) => db.prepare(sql).run(...args);

  return {
    transaction: (fn) => withTransaction(db, fn),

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
        `SELECT COUNT(*) AS n FROM crawl_task
          WHERE round_id = ? AND status IN ('queued', 'running', 'yielding', 'failed_retryable')`,
        roundId,
      ).n > 0;
    },
    countActiveIncrementalTasks() {
      return one(
        `SELECT COUNT(*) AS n FROM crawl_task t JOIN crawl_round r ON r.id = t.round_id
          WHERE t.status IN ${ACTIVE_TASK_STATES} AND r.kind = 'incremental' AND r.status != 'closed'`,
      ).n;
    },
    // 638：旧轮有失败残留（待发布/候选未清）时不关闭——不谎报整轮完成。
    countPendingWorks(roundId) {
      return one(
        `SELECT COUNT(*) AS n FROM crawl_work WHERE round_id = ? AND release_state IN ${PENDING_WORK_STATES}`,
        roundId,
      ).n;
    },
    // 发布判定输入（engine.afterTask）：全部 settling 轮（他轮重试成功也要兑现本轮残留）。
    listRoundsByStatus(status) {
      return all('SELECT * FROM crawl_round WHERE status = ? ORDER BY id', status);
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
    findActiveTaskByArtist(artistId) {
      return one(
        `SELECT * FROM crawl_task WHERE artist_id = ? AND status IN ${ACTIVE_TASK_STATES} ORDER BY id LIMIT 1`,
        artistId,
      ) ?? null;
    },
    listTasksByStatus(statuses) {
      const marks = statuses.map(() => '?').join(', ');
      return all(`SELECT * FROM crawl_task WHERE status IN (${marks}) ORDER BY id`, ...statuses);
    },
    updateTask(id, { status, tier, progressJson, failCount }) {
      const fields = [];
      const args = [];
      if (status != null) { fields.push('status = ?'); args.push(status); }
      if (tier != null) { fields.push('tier = ?'); args.push(tier); }
      if (progressJson !== undefined) { fields.push('progress_json = ?'); args.push(progressJson); }
      if (failCount != null) { fields.push('fail_count = ?'); args.push(failCount); }
      if (!fields.length) return this.getTask(id);
      args.push(id);
      run(`UPDATE crawl_task SET ${fields.join(', ')} WHERE id = ?`, ...args);
      return this.getTask(id);
    },

    // ---- crawl_task_event（133/299—312 事件；1033 逐对回执 kind='pair'）----
    appendTaskEvent({ taskId, ts, kind, detail }) {
      const info = run(
        'INSERT INTO crawl_task_event (task_id, ts, kind, detail_json) VALUES (?, ?, ?, ?)',
        taskId, ts, kind, detail == null ? null : JSON.stringify(detail),
      );
      return Number(info.lastInsertRowid);
    },
    listTaskEvents(taskId) {
      return all('SELECT * FROM crawl_task_event WHERE task_id = ? ORDER BY id', taskId).map((e) => ({
        ...e,
        detail: e.detail_json == null ? null : JSON.parse(e.detail_json),
      }));
    },
    // 636 入流门槛输入＝engine 复用判定的同一口径（跨轮最新一条）：全部逐对回执按
    // source:sourcePid 取最新，不限轮次——他轮重试成功也兑现本轮发布（GM-325 同口径）。
    listLatestPairReceipts() {
      const rows = all(
        `SELECT * FROM crawl_task_event WHERE kind = 'pair' ORDER BY id`,
      );
      const latest = new Map();
      for (const row of rows) {
        const detail = JSON.parse(row.detail_json);
        latest.set(`${detail.source}:${detail.sourcePid}`, detail);
      }
      return [...latest.values()];
    },

    // 637/GM-325（engine revisited 重试判定输入，只读无写路径）：该记录在任意轮是否已有
    // 成功相似度回执（同一 source:sourcePid 取最新一条判定）。
    hasSuccessfulPairReceipt({ source, sourcePid }) {
      const row = one(
        `SELECT detail_json FROM crawl_task_event e WHERE e.kind = 'pair'
          AND json_extract(e.detail_json, '$.source') = ?
          AND json_extract(e.detail_json, '$.sourcePid') = ?
          ORDER BY e.id DESC LIMIT 1`,
        source,
        sourcePid,
      );
      if (!row) return false;
      return Boolean(JSON.parse(row.detail_json).similarityOk);
    },

    // ---- crawl_work（136—142/636—639：候选与发布集合）----
    // 同轮同源同作品唯一（UNIQUE 约束）：重复发现返回既有行，不重复登记。
    recordWork({ roundId, source, workId, artistId, releaseState, now }) {
      const existing = one(
        'SELECT * FROM crawl_work WHERE round_id = ? AND source = ? AND work_id = ?',
        roundId, source, workId,
      );
      if (existing) return existing;
      const info = run(
        `INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at)
          VALUES (?, ?, ?, ?, ?, ?)`,
        roundId, source, workId, artistId, releaseState, now,
      );
      return this.getWork(Number(info.lastInsertRowid));
    },
    getWork(id) {
      return one('SELECT * FROM crawl_work WHERE id = ?', id) ?? null;
    },
    listWorksByState(roundId, states) {
      const marks = states.map(() => '?').join(', ');
      return all(
        `SELECT * FROM crawl_work WHERE round_id = ? AND release_state IN (${marks}) ORDER BY id`,
        roundId, ...states,
      );
    },
    setWorkReleaseState(id, releaseState) {
      run('UPDATE crawl_work SET release_state = ? WHERE id = ?', releaseState, id);
    },

    // ---- rescan_queue（624—634）----
    // 626/634：同画师重复提交合并为一项、保留最早排队位（queued/running 在队即合并）。
    enqueueRescan({ artistId, now }) {
      return withTransaction(db, () => {
        const existing = one(
          "SELECT * FROM rescan_queue WHERE artist_id = ? AND status IN ('queued', 'running') ORDER BY id LIMIT 1",
          artistId,
        );
        if (existing) return { entry: existing, merged: true };
        const info = run(
          'INSERT INTO rescan_queue (artist_id, status, created_at, updated_at) VALUES (?, ?, ?, ?)',
          artistId, 'queued', now, now,
        );
        return { entry: this.getRescan(Number(info.lastInsertRowid)), merged: false };
      });
    },
    // 631：FIFO——id 序＝确认提交先后；认领即置 running（627 防重复执行：running 不再被认领）。
    claimNextRescan() {
      return withTransaction(db, () => {
        const entry = one("SELECT * FROM rescan_queue WHERE status = 'queued' ORDER BY id LIMIT 1");
        if (!entry) return null;
        run("UPDATE rescan_queue SET status = 'running', updated_at = ? WHERE id = ?", Date.now(), entry.id);
        return this.getRescan(entry.id);
      });
    },
    // 632：队列耗尽后失败项独立自动重试——failed_retryable 按 id 序回队一条。
    promoteFailedRescan() {
      return withTransaction(db, () => {
        const entry = one(
          "SELECT * FROM rescan_queue WHERE status = 'failed_retryable' ORDER BY id LIMIT 1",
        );
        if (!entry) return null;
        run("UPDATE rescan_queue SET status = 'queued', updated_at = ? WHERE id = ?", Date.now(), entry.id);
        return this.getRescan(entry.id);
      });
    },
    getRescan(id) {
      return one('SELECT * FROM rescan_queue WHERE id = ?', id) ?? null;
    },
    updateRescan(id, { status }) {
      run('UPDATE rescan_queue SET status = ?, updated_at = ? WHERE id = ?', status, Date.now(), id);
      return this.getRescan(id);
    },
    listRescanByStatus(statuses) {
      const marks = statuses.map(() => '?').join(', ');
      return all(`SELECT * FROM rescan_queue WHERE status IN (${marks}) ORDER BY id`, ...statuses);
    },
  };
}
