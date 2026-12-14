// S04 抓取任务内页只读视图（§5.1 GET /api/dashboard/tasks、/tasks/:id）。
// 只做行组装与只读投影，不写任何表；统计口径只经注入的 counters.js（§3.2-2 单一权威）。
// 136/138/139/203/209/322 等「原版无可靠事实」的指标一律 null＝未知，不以 0／估算／游标差填充。
// 面向用户的固定用词不在本文件表示——载荷只回状态键与数值，文案归 web/dashboard/labels.js。
import { MAIN_SOURCE_KEYS, isMainSource, orderSourceKeys } from './source-order.js';
import { artistResults } from './artist-results.js';
import { projectSourceProgress } from './source-progress.js';

const ATTENTION_STATUSES = ['queued', 'running', 'yielding', 'failed_retryable'];
// 内部常量：无跨模块消费者，不对外导出（E12：公开面必须有调用方）。
const RECENT_WINDOW_MS = 24 * 60 * 60 * 1000;

// 131/260：默认清单＝需关注任务 ＋ 过去连续 24h 内真实完成的任务。
// 完成时刻取任务状态最后一次变更为 done 的真实 updated_at（不伪造完成记录，不按日历日/零点）。
function isRecentCompleted(task, now, windowMs = RECENT_WINDOW_MS) {
  if (task.status !== 'done') return false;
  const at = task.updatedAt ?? task.updated_at;
  return Number.isFinite(at) && at <= now && now - at < windowMs;
}

function defaultTaskRows(rows, now, windowMs = RECENT_WINDOW_MS) {
  return rows.filter((r) => ATTENTION_STATUSES.includes(r.status) || isRecentCompleted(r, now, windowMs));
}

// 249/326：独立核对任务关联、参与、作品与快照。没有可信任务身份的记录不生成轮次卡。
function earlierHistory(db, repository, task, current) {
  const rounds = [];
  if (!current) return { confirmedEmpty: false, incomplete: true, rounds };
  const artist = task.artist_id;
  let incomplete = Boolean(db.prepare(`
    SELECT 1 FROM crawl_task t LEFT JOIN crawl_round r ON r.id=t.round_id
      WHERE t.artist_id=? AND r.id IS NULL
    UNION ALL SELECT 1 FROM crawl_participation p LEFT JOIN crawl_round r ON r.batch_id=p.batch_id
      WHERE p.artist_id=? AND r.id IS NULL
    UNION ALL SELECT 1 FROM crawl_work w LEFT JOIN crawl_round r ON r.id=w.round_id
      WHERE w.artist_id=? AND r.id IS NULL LIMIT 1`).get(artist, artist, artist));
  const rows = db.prepare(`
    SELECT r.*, s.taken_at, s.snapshot_json,
      EXISTS(SELECT 1 FROM crawl_task t WHERE t.round_id=r.id AND t.artist_id=?) AS linked,
      EXISTS(SELECT 1 FROM crawl_work w WHERE w.round_id=r.id AND w.artist_id=?) AS has_work,
      EXISTS(SELECT 1 FROM crawl_participation p WHERE p.batch_id=r.batch_id AND p.artist_id=?) AS participated
    FROM crawl_round r LEFT JOIN crawl_round_stat s ON s.id=(
      SELECT id FROM crawl_round_stat WHERE round_id=r.id ORDER BY id DESC LIMIT 1)
    WHERE r.started_at < ? OR (r.started_at = ? AND r.id < ?)
    ORDER BY r.started_at DESC, r.id DESC`).all(
    artist, artist, artist, current.started_at, current.started_at, current.id,
  );
  for (const r of rows) {
    let raw = null;
    if (r.snapshot_json != null) {
      try { raw = JSON.parse(r.snapshot_json); } catch { incomplete = true; }
      if (!raw?.artists) incomplete = true;
    }
    const slice = raw?.artists?.[artist];
    if (!r.linked) {
      if (slice != null || r.has_work || r.participated) incomplete = true;
      continue;
    }
    const { sources, taskEvents } = artistResults(
      repository, r.id, artist, slice?.sources, repository.listParticipation(r.batch_id),
    );
    rounds.push({
      roundId: r.id, batchId: r.batch_id, kind: r.kind, status: r.status,
      startedAt: r.started_at, endedAt: r.ended_at, takenAt: r.taken_at,
      snapshot: slice == null && !sources.length ? null : { ...slice, sources },
      summary: raw == null ? null : { newPages: raw.newPages, workCounts: raw.workCounts },
      taskEvents,
    });
  }
  return { confirmedEmpty: !incomplete && rounds.length === 0, incomplete, rounds };
}

export function createTaskView({ db, repository, counters, artistName, clock, accountsOf = () => [] }) {
  // 每轮只扫描一次，避免任务列表逐画师重复扫描整轮作品。
  function cardCount(cache, roundId, artistId) {
    if (!cache.has(roundId)) {
      const counts = new Map();
      for (const work of repository.listWorksByRound(roundId)) {
        counts.set(work.artist_id, (counts.get(work.artist_id) ?? 0) + 1);
      }
      cache.set(roundId, counts);
    }
    return cache.get(roundId).get(artistId) ?? 0;
  }

  const rowOf = (task, cache, now) => ({
    id: task.id,
    artistId: task.artist_id,
    artistName: artistName(task.artist_id),
    roundId: task.round_id,
    status: task.status,
    tier: task.tier,
    scope: task.scope,
    failCount: task.fail_count,
    // 132：无可靠页数事实源 → 如实未知；卡片数取真实在册登记行。
    pagesCompleted: null,
    cardCount: cardCount(cache, task.round_id, task.artist_id),
    createdAt: task.created_at,
    updatedAt: task.updated_at,
    completedAt: task.status === 'done' ? task.updated_at : null,
    progress: task.progress_json ? JSON.parse(task.progress_json) : null,
    recentCompleted: isRecentCompleted(task, now),
  });

  return {
    listTasks() {
      const now = clock();
      const cache = new Map();
      const rows = repository.listAllTasks().map((t) => rowOf(t, cache, now));
      return {
        tasks: defaultTaskRows(rows, now),
        allTasks: rows, // 131：其余状态仍可经筛选/详情查询，不因默认筛选被删除
        now,
        windowMs: RECENT_WINDOW_MS,
      };
    },

    taskDetail(id) {
      const task = repository.getTask(id);
      if (task == null) return null; // 272：任务确已不可用 → 如实不可用，不伪造成功
      const now = clock();
      const round = repository.getRound(task.round_id);
      const events = repository.listTaskEvents(id);
      // 136/138/313（E02）：单画师任务只消费本画师在本轮的真实统计，不串入其他画师成果。
      const metrics = counters.roundMetrics(task.round_id, { artistId: task.artist_id });
      const snapshot = counters.roundSnapshot(task.round_id, { now, artistId: task.artist_id });

      // 133/299：失败与恢复事件。逐对回执 kind='pair' 与本轮 P 页事实流
      // kind='page_facts_pending'／'page_facts_known' 都是后台事实，不是用户可点的失败/恢复
      // 时间线条目（同排除）。保留原始 detail 全量，不以摘要代替详细事件；无恢复记录不臆造
      // 恢复结果。chainId＝同一故障链的可验证关联（调度层写入 detail，投影提升到顶层供合并消费）。
      const timeline = events
        .filter((e) => e.kind !== 'source_fetched' && e.kind !== 'p_valid_detail' && e.kind !== 'pair' && e.kind !== 'page_facts_pending' && e.kind !== 'page_facts_known')
        .map((e) => ({
          id: e.id,
          ts: e.ts,
          kind: e.kind,
          chainId: e.detail?.chainId ?? null,
          // 261-09/10：真实失败类型由唯一写者写入 detail.type，提升到顶层供时间线选标签
          //（与 chainId 同法）；无类型如实 null，不按 reason 猜。
          type: e.detail?.type ?? null,
          source: e.detail?.source ?? null,
          summary: e.detail?.reason ?? null,
          detail: e.detail,
        }))
        .sort((a, b) => b.ts - a.ts || b.id - a.id);

      // 135—142/262/290—298/331/332：来源进度。三主来源固定保留身份（Y→P→D），本轮真实
      // 登记到的低频来源按登记顺序追加，统一由 source-order 判定 main／其他（UI 不再过滤）。
      // checked/newPages 取 counters 快照（本轮在册登记行，136/138「新增统计需求」由 M2
      // counters 交付）；retained 只取已结算行的可信新增口径（210/259：待结算不冒充真实新增）。
      // 其余原版无可靠事实一律 null＝未知。
      const snapSource = (key) => snapshot?.sources?.[key] ?? null;
      const metSource = (key) => metrics?.sources?.[key] ?? null;
      const sourceKeys = orderSourceKeys([
        ...MAIN_SOURCE_KEYS,
        ...Object.keys(snapshot?.sources ?? {}),
        ...Object.keys(metrics?.sources ?? {}),
      ]);
      // 290（E07）：已确认恢复的故障链集合（recovery 事件携带同链 chainId）。
      const recoveredChains = new Set(
        timeline.filter((e) => e.kind === 'recovery' && e.chainId != null).map((e) => e.chainId),
      );
      // 290/294/295（E07）：只有「未确认恢复」的真实失败才算当前异常——同链已有恢复事件时
      // 旧采样不得继续冒充当前确证异常；无 chainId 的失败无法配对恢复，仍如实计为未恢复。
      const anomalySources = new Set(sourceKeys.filter((key) => timeline.some(
        (e) => e.kind === 'failure' && e.source === key && (e.chainId == null || !recoveredChains.has(e.chainId)),
      )));
      const stats = {};
      for (const key of sourceKeys) {
        stats[key] = {
          checked: snapSource(key)?.checked ?? null,
          retained: metSource(key)?.retained ?? null,
          validDetail: key === 'P' ? metSource(key)?.validDetail ?? null : null,
          basicDetail: key === 'P' ? metSource(key)?.basicDetail ?? null : null,
          pidPages: metSource(key)?.pidPages,
          pageInfo: key === 'P' ? metSource(key)?.pageInfo ?? null : null,
        };
      }
      const sourceProgress = projectSourceProgress({
        sourceKeys,
        isMain: isMainSource,
        accounts: accountsOf(task.artist_id),
        facts: (task.progress_json ? JSON.parse(task.progress_json) : null)?.facts ?? {},
        stats,
        anomalies: anomalySources,
      });

      // 313—319/433（E08/315）：来源卡＝三项摘要；完整详情另带来源级完整/部分作品数、
      // 已重复图片页与待确认图片页数（同一 counters 判定），使「完整来源详情」不再只是
      // 摘要的重复。未知不以 0 代：来源含不可核实作品时 counters 已给 null。
      const lastRoundSources = sourceKeys.map((key) => ({
        key,
        main: isMainSource(key),
        ...(key === 'P' ? { validDetail: metSource(key)?.validDetail ?? null } : {}),
        newCount: metSource(key)?.retained ?? null,
        checked: snapSource(key)?.checked ?? null,
        newPages: snapSource(key)?.newPages ?? null,
        dupPages: metSource(key)?.dupPages ?? null,
        completeWorks: metSource(key)?.completeWorks ?? null,
        partialWorks: metSource(key)?.partialWorks ?? null,
        pendingPages: metSource(key)?.pendingPages ?? null,
      }));

      // 321—325/432：整轮三固定重点指标（缺可信数据保留卡位＝前端显示未知/待核实，不填 0）。
      const summary = {
        kpis: [
          { key: 'newPages', value: snapshot?.newPages ?? null },
          { key: 'completeWorks', value: snapshot?.workCounts?.completeWorks ?? null },
          { key: 'partialWorks', value: snapshot?.workCounts?.partialWorks ?? null },
        ],
        rows: [
          { key: 'checked', value: sumSources(metrics?.sources, 'checked') },
          { key: 'retained', value: sumSources(metrics?.sources, 'retained') },
          { key: 'pending', value: pendingTotal(metrics?.pendingCounts) },
          { key: 'summaryFinal', value: metrics?.summaryFinal ?? false },
          { key: 'unknown', value: (snapshot?.unknown ?? []).length },
        ],
      };

      return {
        task: rowOf(task, new Map(), now),
        round: round == null ? null : {
          id: round.id,
          batchId: round.batch_id,
          kind: round.kind,
          status: round.status,
          startedAt: round.started_at,
          endedAt: round.ended_at,
        },
        sourceProgress,
        events: timeline,
        lastRound: { sources: lastRoundSources, summary },
        history: earlierHistory(db, repository, task, round),
      };
    },
  };
}

function sumSources(sources, field) {
  if (sources == null) return null;
  const vals = Object.values(sources).map((s) => s[field]).filter((v) => v != null);
  return vals.length ? vals.reduce((a, b) => a + b, 0) : null;
}

function pendingTotal(counts) {
  if (counts == null) return null;
  const vals = Object.values(counts);
  return vals.length ? vals.reduce((a, b) => a + b, 0) : 0;
}
