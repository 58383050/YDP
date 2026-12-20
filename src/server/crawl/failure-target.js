// G-CAND-128 / F-01：抓取报错「目标对象」的唯一解析点。
// 一条报错的对象＝该画师该错误类型仍开放的失败链里最近一次失败的任务。
// B04 通知卡的 target 与画师行错误文字的可用资格都只由本模块决定，左右两侧不各自决定；
// 行内入口失去对应时（该行任务已不是当前目标）走既有失效提示，不猜目标、不跳别的任务。
// 纯函数：输入各候选任务的失败/恢复事件，输出 failureKey(artistId, type) → taskId。

// 故障链可能仍开放的任务＝全部未终结状态（自动重试会把失败任务回队）；
// failed_terminal 是左侧行记录显示错误的终态，也属同一条报错事实。
export const OPEN_FAILURE_TASK_STATES = Object.freeze([
  'queued', 'running', 'yielding', 'failed_retryable', 'failed_terminal',
]);

// 仍开放的失败＝最后一次 recovery 之后的 failure 事件（通知卡聚合同一口径）。
export function openFailures(events) {
  const recovered = events.findLastIndex((event) => event.kind === 'recovery');
  return events.slice(recovered + 1).filter((event) => event.kind === 'failure');
}

// 该任务当前报错＝开放链里最后一条失败事件；无开放失败返回 null。
// 未知类型（detail.type=null）是合法报错，不能与「无报错」混为一谈，故返回事件而非类型。
export function currentFailure(events) {
  const open = openFailures(events);
  return open.length === 0 ? null : open[open.length - 1];
}

// 报错分组键的唯一拼装点：同一画师同一错误类型＝同一张通知卡／同一行内入口。
export function failureKey(artistId, type, reason = null) {
  return type == null ? `${artistId}:${type}:${reason ?? ''}` : `${artistId}:${type}`;
}

export function currentFailureTargets(failures) {
  const targets = new Map();
  for (const { artistId, taskId, events } of failures) {
    for (const failure of openFailures(events)) {
      const key = failureKey(artistId, failure.detail.type, failure.detail.reason);
      const current = targets.get(key);
      // 最近一次失败决定目标；同一毫秒取较大的任务 id（任务 id 单调，与事件先后同向）。
      if (current === undefined
        || failure.ts > current.ts
        || (failure.ts === current.ts && taskId > current.taskId)) {
        targets.set(key, { taskId, ts: failure.ts });
      }
    }
  }
  return new Map([...targets].map(([key, { taskId }]) => [key, taskId]));
}
