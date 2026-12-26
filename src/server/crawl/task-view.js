// S04 任务列表只读投影（供诊断包 taskStatusOf 消费，按需关注任务＋24 小时内完成筛选）。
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

export function createTaskView({ repository, artistName, clock }) {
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
  };
}
