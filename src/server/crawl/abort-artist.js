// 719（GM-088）：移除画师时终止该画师未完成抓取与重扫排队；范围只限该画师，已完成不动。
// 只经仓储既有导出（listTasksByStatus/updateTask/listRescanByStatus/updateRescan）落库，
// 不新增第二条写路径——235 负向断言要求 crawl 仓储不提供排除/跳过类写面。
const UNFINISHED_TASK_STATES = ['queued', 'running', 'yielding', 'failed_retryable'];
const UNFINISHED_RESCAN_STATES = ['queued', 'running', 'failed_retryable'];

export function abortArtist({ repository, artistId }) {
  let abortedTasks = 0;
  for (const task of repository.listTasksByStatus(UNFINISHED_TASK_STATES)) {
    if (task.artist_id !== artistId) continue;
    repository.updateTask(task.id, { status: 'failed_terminal' });
    abortedTasks += 1;
  }
  for (const entry of repository.listRescanByStatus(UNFINISHED_RESCAN_STATES)) {
    if (entry.artist_id !== artistId) continue;
    repository.updateRescan(entry.id, { status: 'done' });
  }
  return { abortedTasks };
}
