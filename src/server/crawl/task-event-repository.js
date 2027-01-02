// crawl_task_event 唯一写者（方案 §3.2-1）：133/299—312 失败/恢复事件、1033 逐对回执、
// 259/r10 本轮 P 页事实流（page_facts_pending／page_facts_known）。
// 按 repository.js 原有的 `// ---- crawl_task_event ----` 功能边界拆出：最高要求 2 的
// 20 KB 机检要求单文件 ≤20000 B，r10 的 E04 需新增一条按任务列举读面，而 repository.js
// 改前已 19946 B（仅 54 B 余量），新增任何读面都超限，故按功能边界拆分而非压缩或造新层。
// 调用面不变：仍经 createCrawlRepository 组合出的 repository.<method> 消费。
import { OPEN_FAILURE_TASK_STATES } from './failure-target.js';

export function createTaskEventRepository({ one, all, run, inTransaction }) {
  const emptyIndex = () => ({ cursor: 0, latest: new Map(), waiting: new Map(), byWork: new Map() });
  // @state-holder committed pair receipts. A transaction always reads its own temporary projection.
  const committed = emptyIndex();
  function pairIndex() {
    const index = inTransaction() ? emptyIndex() : committed;
    advance(index, -1);
    return index;
  }

  function advance(index, limit) {
    const { latest, waiting } = index;
    const tail = one('SELECT COALESCE(MAX(id), 0) AS id FROM crawl_task_event').id;
    if (tail === index.cursor) return 0;
    const rows = all(`SELECT id, task_id, detail_json FROM crawl_task_event
      WHERE id > ? AND id <= ? AND kind = 'pair' ORDER BY id LIMIT ?`, index.cursor, tail, limit);
    for (const row of rows) {
      const detail = JSON.parse(row.detail_json);
      const key = `${detail.source}:${detail.sourcePid}`;
      for (const workId of latest.get(key)?.detail.pendingWorks ?? []) {
        const keys = waiting.get(workId);
        keys.delete(key);
        if (!keys.size) waiting.delete(workId);
      }
      const previous = latest.get(key);
      if (previous && previous.detail.workId !== detail.workId) {
        const keys = index.byWork.get(previous.detail.workId);
        keys.delete(key);
        if (!keys.size) index.byWork.delete(previous.detail.workId);
      }
      if (!index.byWork.has(detail.workId)) index.byWork.set(detail.workId, new Set());
      index.byWork.get(detail.workId).add(key);
      latest.set(key, { taskId: row.task_id, detail, order: previous?.order ?? row.id });
      for (const workId of detail.pendingWorks ?? []) {
        if (!waiting.has(workId)) waiting.set(workId, new Set());
        waiting.get(workId).add(key);
      }
    }
    // A full warmup page can have further receipts. Otherwise the whole
    // event range has been consumed, including trailing non-pair events.
    index.cursor = rows.length === limit ? rows.at(-1).id : tail;
    return rows.length;
  }

  // 199/203（MP03=C）：本轮 P 详情事实。每个 PID 只取最新一条观测（一个 PID 只计一个基本详情）；
  // basicDetail＝基本详情成立数，pageInfo＝这些 PID 的逐页必要信息完成度（4/5 不得写成 5/5）。
  // 页总数或分子不可靠（pagesPending / 旧事件无该字段）时 pageInfo 如实为 null（未知）。
  function pixivDetailFacts(roundIds, artistId) {
    const marks = roundIds.map(() => '?').join(', ');
    const rows = all(
      `SELECT e.detail_json AS detail
         FROM crawl_task_event e JOIN crawl_task t ON t.id = e.task_id
        WHERE t.round_id IN (${marks}) AND (? IS NULL OR t.artist_id = ?)
          AND e.kind = 'p_valid_detail'
        ORDER BY e.id`,
      ...roundIds, artistId, artistId,
    ).map((row) => JSON.parse(row.detail));
    if (rows.length === 0) return { validDetail: null, basicDetail: null, pageInfo: null };
    const pidOf = (detail) => detail.pid ?? detail.sourcePid ?? null;
    const latest = new Map();
    for (const detail of rows) {
      const pid = pidOf(detail);
      if (pid != null) latest.set(pid, detail);
    }
    const completePids = new Set(rows.filter((detail) => detail.sourcePid != null).map((detail) => detail.sourcePid));
    const basicKnown = rows.some((detail) => detail.basic !== undefined);
    const basicPids = [...latest.values()].filter((detail) => detail.basic === true);
    const pidPages = basicPids.map(detail => ({
      pid: pidOf(detail), complete: detail.pagesComplete ?? null, total: detail.pagesTotal ?? null,
    }));
    let pageInfo = null;
    if (basicPids.length > 0 && basicPids.every((detail) => Number.isInteger(detail.pagesTotal) && Number.isInteger(detail.pagesComplete))) {
      pageInfo = {
        complete: basicPids.reduce((sum, detail) => sum + detail.pagesComplete, 0),
        total: basicPids.reduce((sum, detail) => sum + detail.pagesTotal, 0),
      };
    }
    return {
      validDetail: completePids.size,
      basicDetail: basicKnown ? basicPids.length : null,
      pageInfo, pidPages,
    };
  }
  return {
    async warmPairReceipts(signal, yieldBackground = () => new Promise(setImmediate)) {
      while (!signal.aborted && !inTransaction() && advance(committed, 256) === 256) {
        await yieldBackground();
      }
    },
    appendTaskEvent({ taskId, ts, kind, detail }) {
      const info = run(
        'INSERT INTO crawl_task_event (task_id, ts, kind, detail_json) VALUES (?, ?, ?, ?)',
        taskId, ts, kind, detail == null ? null : JSON.stringify(detail),
      );
      return Number(info.lastInsertRowid);
    },
    // 259/E02 本轮 P 页事实：目标任务由调用方显式给出（engine.processRecord 手里就有当前
    // task.id），不查询、不猜、不遍历——目标唯一，无跨轮歧义。detail.workId 同源，kind／ts
    // 由调用方给；写动作仍经 appendTaskEvent 单一组装（与补捞侧共用，不复制组装副本）。
    recordPageFact({ taskId, workId, ts, kind }) {
      return this.appendTaskEvent({ taskId, ts, kind, detail: { workId } });
    },
    // 补捞路径（组合根 createBackfill 回调）：回调只收 { workId, source }，手里没有 task 上下文。
    // 该 work 在全部未结算轮各写一条——同一事实对每一轮都为真，每轮各有自己的事实流
    //（settlement.latestPageFactEvent 按本轮 roundIds 只取本轮任务事件，互不串轮）。
    // 规则边界：
    //   - 0 条未结算轮 → 不写（不建任务、不预填、不造行；第 4 项）；
    //   - ≥2 条未结算轮 → 全写，不得只挑一轮（旧 ORDER BY w.id DESC LIMIT 1 猜轮已整体删除）；
    //   - 某轮 crawl_work 行在、但该轮任务行缺失（轮已收口）→ 跳过该轮，不建任务。
    // 旧签名 recordPageFact({workId, source, ts, kind}) 的「按 work JOIN 猜最近一轮」分支不留兼容层。
    recordPageFactForWork({ workId, source, ts, kind }) {
      const rounds = all(
        `SELECT DISTINCT w.round_id, w.artist_id FROM crawl_work w
          WHERE w.work_id = ? AND w.source = ? AND w.settlement != 'settled'`,
        workId, source,
      );
      const ids = [];
      for (const r of rounds) {
        const task = one('SELECT id FROM crawl_task WHERE round_id = ? AND artist_id = ? LIMIT 1', r.round_id, r.artist_id);
        if (task) ids.push(this.appendTaskEvent({ taskId: task.id, ts, kind, detail: { workId } }));
      }
      return ids;
    },
    pixivDetailFacts,
    listFailureChains() {
      const states = OPEN_FAILURE_TASK_STATES.map(() => '?').join(',');
      const rows = all(
        `SELECT task.id AS taskId, task.artist_id AS artistId, task.status,
                event.ts, event.kind, event.detail_json
         FROM crawl_task_event event JOIN crawl_task task ON task.id = event.task_id
         JOIN artist ON artist.id = task.artist_id
         WHERE event.kind IN ('failure','recovery') AND task.status IN (${states})
         ORDER BY event.task_id, event.id`, ...OPEN_FAILURE_TASK_STATES,
      );
      return Array.from(Map.groupBy(rows, row => row.taskId), ([taskId, chain]) => ({
        taskId, artistId: chain[0].artistId, status: chain[0].status,
        events: chain.map(({ ts, kind, detail_json }) => ({ ts, kind, detail: JSON.parse(detail_json) })),
      }));
    },
    listTaskEvents(taskId) {
      return all('SELECT * FROM crawl_task_event WHERE task_id = ? ORDER BY id', taskId).map((e) => ({
        ...e,
        detail: e.detail_json == null ? null : JSON.parse(e.detail_json),
      }));
    },
    // 636 入流门槛输入＝engine 复用判定的同一口径（跨轮最新一条）：全部逐对回执按
    // source:sourcePid 取最新，不限轮次——他轮重试成功也兑现本轮发布（GM-325 同口径）。
    listLatestPairReceipts(workIds) {
      const { latest, byWork } = pairIndex();
      if (!workIds) return Array.from(latest.values(), ({ detail }) => detail);
      const rows = [];
      for (const id of workIds) {
        for (const key of byWork.get(id) ?? []) rows.push(latest.get(key));
      }
      return rows.sort((a, b) => a.order - b.order).map(row => row.detail);
    },
    listPairReceiptsAwaitingCover(workId) {
      const { latest, waiting } = pairIndex();
      return Array.from(waiting.get(workId) ?? [], key => latest.get(key));
    },
    listGatePendingGroups() {
      // 问题：原 crawl_round CROSS JOIN 会强制扫全量轮次表（2.4 万轮），单次耗时 >120ms；
      // 改为常规 JOIN 命中 idx_crawl_work_gate_pending 部分覆盖索引，只扫极少量待发布行。
      return all(
        `SELECT DISTINCT w.round_id AS roundId, w.artist_id AS artistId,
                (SELECT t.id FROM crawl_task t WHERE t.round_id = w.round_id AND t.artist_id = w.artist_id ORDER BY t.id DESC LIMIT 1) AS taskId
           FROM crawl_work w JOIN crawl_round r ON r.id = w.round_id
          WHERE w.release_state = 'gate_pending' AND r.status != 'closed'
          ORDER BY w.round_id, w.artist_id`,
      ).filter((row) => row.taskId != null);
    },
    listGatePendingRecoveryPage({ roundId, artistId, afterId = 0, limit = 32, incompleteNewSiteWorkIds = null }) {
      const { latest } = pairIndex();
      const rows = all(
        `SELECT w.id AS crawlWorkId, w.source, w.work_id AS workId, w.initial_site AS initialSite,
                (SELECT ws.source_pid FROM work_source ws WHERE ws.work_id = w.work_id AND ws.source = w.source ORDER BY ws.id LIMIT 1) AS sourcePid,
                (SELECT v.resolution FROM work_version v WHERE v.work_id = w.work_id AND v.resolution IS NOT NULL
                   ORDER BY CASE WHEN v.source = w.source THEN 0 ELSE 1 END, v.page_key IS NULL, v.id LIMIT 1) AS resolution,
                (SELECT v.page_key FROM work_version v WHERE v.work_id = w.work_id AND v.resolution IS NOT NULL
                   ORDER BY CASE WHEN v.source = w.source THEN 0 ELSE 1 END, v.page_key IS NULL, v.id LIMIT 1) AS pageKey
           FROM crawl_work w
          WHERE w.round_id = ? AND w.artist_id = ? AND w.release_state = 'gate_pending' AND w.id > ?
          ORDER BY w.id LIMIT ?`,
        roundId, artistId, afterId, limit,
      );
      const lastId = rows.length ? rows.at(-1).crawlWorkId : afterId;
      const items = rows.filter((row) => {
        if (row.sourcePid == null || row.resolution == null) return false;
        if (row.source === 'P' && row.pageKey == null) return false;
        const receipt = latest.get(`${row.source}:${row.sourcePid}`)?.detail;
        if (!receipt?.similarityOk) return true;
        return row.initialSite === 1 && Boolean(incompleteNewSiteWorkIds?.has(row.workId));
      });
      return { items, lastId, more: rows.length === limit };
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
    // 合格补回判定：只在更早轮集合内取该作品的公开回执（source＋sourcePid 两参数齐全）。
    hasSuccessfulPairReceiptInRounds({ source, sourcePid, roundIds }) {
      if (roundIds.length === 0) return false;
      const marks = roundIds.map(() => '?').join(', ');
      const row = one(
        `SELECT e.detail_json FROM crawl_task_event e
           JOIN crawl_task t ON t.id = e.task_id
          WHERE e.kind = 'pair' AND t.round_id IN (${marks})
            AND json_extract(e.detail_json, '$.source') = ?
            AND json_extract(e.detail_json, '$.sourcePid') = ?
          ORDER BY e.id DESC LIMIT 1`,
        ...roundIds, source, sourcePid,
      );
      if (!row) return false;
      return Boolean(JSON.parse(row.detail_json).similarityOk);
    },
  };
}
