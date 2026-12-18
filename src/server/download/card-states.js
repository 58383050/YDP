// R-16：卡片下载任务状态读面。问题＝「这张卡当前有没有在办任务、处于哪一步」。
// 只读下载域既有事实（download_task 与 download_deferred），不碰本地文件态（那在 waterfall/repository）。
import { isActiveStatus } from './task-status.js';

function keyOf(workId, pageKey) {
  return `${workId}#${pageKey ?? ''}`;
}

export function createCardStates({ repo }) {
  function statesOf(items) {
    const wanted = new Set(items.map((item) => keyOf(Number(item?.workId), item?.pageKey)));
    const byKey = new Map();
    // listTasks 按 id 递增：同一卡后建任务覆盖先前任务；完成清掉旧角标，中止展示取消。
    for (const task of repo.listTasks()) {
      const key = keyOf(task.work_id, task.page_key);
      if (!wanted.has(key)) continue;
      if (isActiveStatus(task.status)) byKey.set(key, task.status);
      else if (task.status === 'aborted') byKey.set(key, 'cancelled');
      else byKey.delete(key);
    }
    // 暂缓请求（来源恢复后自动重试）是「已入队但尚未开始」，只让位给已开始/已排队的任务。
    for (const row of repo.listDeferred()) {
      const key = keyOf(row.workId, row.pageKey);
      if (wanted.has(key) && !['running', 'pending'].includes(byKey.get(key))) byKey.set(key, row.offline ? 'paused' : 'waiting');
    }
    return byKey;
  }

  return { statesOf };
}
