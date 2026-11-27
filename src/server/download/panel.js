// 任务面板读模型（717/718/732/R7）：运行面板＝未完成任务＋来源暂不可达等待项＋实时字节进度＋计数角标；
// 历史只取本次运行完成项。行只出前端面板真实读取的字段；进度来自 progress.js（无 ETA，83）。
import { isActiveStatus } from './task-status.js';
import { pageIndexOf } from '../platform/page-key.js';

function view(task, progress) {
  return {
    id: task.id,
    workId: task.work_id,
    pageIndex: task.page_index,
    status: task.status,
    attempts: task.attempts,
    error: task.last_error ?? null,
    lossy: task.lossy,
    fileRelPath: task.target_rel_path,
    receivedBytes: progress?.receivedBytes ?? 0,
    totalBytes: progress?.totalBytes ?? null,
  };
}

function deferredView(row) {
  return {
    id: `deferred:${row.workId}:${row.pageKey ?? ''}`,
    workId: row.workId,
    pageIndex: pageIndexOf(row.pageKey) ?? 0,
    status: 'waiting',
    // 断网等待与取件阶段的连接失败同一错误码；其他原因的等待不带 error。
    ...(row.offline && { error: 'download_connection' }),
  };
}

export function buildPanel({ tasks, deferred = [], runEpoch, progressOf = () => null }) {
  const running = [
    ...tasks.filter((task) => isActiveStatus(task.status)).map((task) => view(task, progressOf(task.id))),
    ...deferred.map(deferredView),
  ];
  const history = tasks
    .filter((task) => task.status === 'completed' && task.run_epoch === runEpoch)
    .map((task) => view(task, null));
  const badge = { running: 0, failed: 0, completed: history.length };
  for (const item of running) {
    if (item.status === 'failed') badge.failed += 1;
    else badge.running += 1;
  }
  return { running, history, badge };
}
