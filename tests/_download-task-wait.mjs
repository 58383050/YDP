// 下载用例的任务状态等待（单元与集成共用）。
// 真实图像解码走线程池，耗时与事件循环轮数无关：按任务实际状态等待，超时报实测行。
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';

export async function reach(repo, taskId, status) {
  const startedAt = Date.now();
  let row = repo.getTask(taskId);
  while (row.status !== status && Date.now() - startedAt < 10_000) {
    await delay(10);
    row = repo.getTask(taskId);
  }
  assert.equal(
    row.status,
    status,
    `任务 ${taskId} 等待 ${Date.now() - startedAt}ms 未到 ${status}：status=${row.status} attempts=${row.attempts} last_error=${row.last_error}`,
  );
}
