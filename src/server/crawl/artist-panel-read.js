// 行内状态＝任务真实调度状态（G-CAND-128：所有真实状态在主行直显，错误文字是可点击入口）。
// failed_retryable 是真实失败（自动重试把任务回队前，failure 事件已落、B04 卡已出），
// 必须投影成错误态，否则行内只有进度文字、与右侧同一条报错不同源。
// errorEntry：该行报错是否仍是 F13 卡的目标——由 crawl/failure-target.js 与右侧卡同一解析决定，
// 本读面不另立一套判定；失去对应（同画师同类型已有更新的失败任务）时行内入口走失效提示。
import { currentFailure, currentFailureTargets, failureKey, openFailures, OPEN_FAILURE_TASK_STATES } from './failure-target.js';

const TASK_STATES = Object.freeze({
  queued: 'queued',
  running: 'scanning',
  yielding: 'queued',
  failed_retryable: 'failed',
  failed_terminal: 'failed',
});

const ERROR_STATES = new Set(['failed', 'retry_failed']);

export function createArtistCrawlRead(db, failureIndex = null) {
  // 问题：相关子查询原先让 SQLite 先扫 crawl_task(artist_id) 再回表判 scope 并建临时 B-Tree 排序（单次 659ms）；
  // 改由 rescan_execution_round CROSS JOIN crawl_task 配合 067 部分覆盖索引与 MAX(task.id) 消除回表与排序。
  const rescans = db.prepare(
    `SELECT q.artist_id, q.id AS queueId, q.status AS queueStatus, t.id, t.status, t.fail_count
       FROM rescan_queue q
       LEFT JOIN crawl_task t ON t.id = (
         SELECT MAX(task.id) FROM rescan_execution_round x
         CROSS JOIN crawl_task task ON task.round_id = x.round_id AND task.artist_id = q.artist_id
         WHERE x.rescan_id = q.id AND task.scope = 'full_history'
       )
      WHERE q.status != 'done' ORDER BY q.id`,
  );
  // 该画师仍开放故障链上的全部任务事件（与通知提供方同一状态集合与同一 openFailures 口径）。
  const failureEvents = failureIndex ? null : db.prepare(
    `SELECT t.artist_id, t.id AS taskId, t.status, e.kind, e.ts, e.detail_json
       FROM crawl_task t JOIN crawl_task_event e ON e.task_id = t.id
      WHERE t.status IN (${OPEN_FAILURE_TASK_STATES.map(() => '?').join(', ')})
        AND e.kind IN ('failure', 'recovery')
      ORDER BY t.id, e.id`,
  );
  // 问题：无事件类型部分索引时，下面三处 EXISTS/NOT EXISTS 会借 idx_crawl_task_event_task_ts 穿扫百万条 p_valid_detail/pair 并逐行 json_extract（单次 633ms）；
  // 依赖 067 的四张部分覆盖索引直接定位 source_fetched、page_facts_pending/known 与未完成同轮任务。
  const success = db.prepare(
    `SELECT t.artist_id, MAX(t.updated_at) AS lastSuccessAt
       FROM crawl_task t
      WHERE t.status = 'done'
        AND EXISTS (SELECT 1 FROM crawl_task_event e WHERE e.task_id = t.id AND e.kind = 'source_fetched')
        AND NOT EXISTS (
          SELECT 1 FROM crawl_task other
           WHERE other.round_id = t.round_id AND other.artist_id = t.artist_id AND other.status != 'done'
        )
        AND NOT EXISTS (
          SELECT 1 FROM crawl_task_event pending JOIN crawl_task other ON other.id = pending.task_id
           WHERE other.round_id = t.round_id AND other.artist_id = t.artist_id
             AND pending.kind = 'page_facts_pending'
             AND NOT EXISTS (
               SELECT 1 FROM crawl_task_event recovered
                WHERE recovered.task_id = pending.task_id AND recovered.kind = 'page_facts_known'
                  AND recovered.id > pending.id
                  AND json_extract(recovered.detail_json, '$.workId') = json_extract(pending.detail_json, '$.workId')
             )
        )
      GROUP BY t.artist_id`,
  );

  const byArtist = row => row.artist_id;
  const queues = Map.groupBy(rescans.all(), byArtist);
  const prebuiltFailures = failureIndex && queues.size ? failureIndex.byArtist() : null;
  const events = !failureIndex && queues.size ? Map.groupBy(failureEvents.all(...OPEN_FAILURE_TASK_STATES), byArtist) : new Map();
  const lastSuccess = new Map(success.all().map(row => [row.artist_id, row.lastSuccessAt]));

  // 按任务归组失败/恢复事件，供统一解析（不另存第二份失败事实）。
  function failuresOf(artistId) {
    if (prebuiltFailures) return prebuiltFailures.get(artistId) ?? [];
    const byTask = new Map();
    for (const row of events.get(artistId) ?? []) {
      const task = byTask.get(row.taskId) ?? { artistId, taskId: row.taskId, status: row.status, events: [] };
      task.events.push({
        kind: row.kind,
        ts: row.ts,
        detail: row.detail_json === null ? null : JSON.parse(row.detail_json),
      });
      byTask.set(row.taskId, task);
    }
    return [...byTask.values()];
  }

  return (artistId) => {
    const rawTasks = (queues.get(artistId) ?? []).flatMap(({ queueId, queueStatus, id, status, fail_count: failCount }) => {
      const state = status === 'failed_terminal' && failCount > 1
        ? 'retry_failed' : TASK_STATES[status ?? queueStatus];
      return state ? [{ id, queueId, state }] : [];
    });
    if (rawTasks.some((task) => ERROR_STATES.has(task.state))) {
      const failures = failuresOf(artistId);
      const targets = currentFailureTargets(failures);
      const failureByTask = new Map(failures.map((task) => [task.taskId, currentFailure(task.events)]));
      const failureCounts = new Map();
      for (const task of failures) {
        for (const failure of openFailures(task.events)) {
          const key = failureKey(artistId, failure.detail.type, failure.detail.reason);
          failureCounts.set(key, (failureCounts.get(key) ?? 0) + 1);
        }
      }
      for (const task of rawTasks) {
        if (!ERROR_STATES.has(task.state)) continue;
        const failure = failureByTask.get(task.id) ?? null;
        task.errorEntry = failure !== null
          && targets.get(failureKey(artistId, failure.detail.type, failure.detail.reason)) === task.id;
        if (failure !== null) {
          task.errorCount = failureCounts.get(failureKey(artistId, failure.detail.type, failure.detail.reason)) ?? 1;
        }
      }
    }
    return { tasks: rawTasks, lastSuccessAt: lastSuccess.get(artistId) ?? null };
  };
}
