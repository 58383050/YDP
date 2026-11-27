// 下载域读模型（717/718/724/732/733/739）：运行面板与本次运行历史。
// 移走本文件则只剩 panel/history 两类输出失效，请求、执行、中止不受影响。
import { buildPanel } from './panel.js';

export function createDownloadReadModel({ repo, runEpoch, progressOf }) {
  return {
    panel() {
      return buildPanel({
        tasks: repo.listTasks(),
        deferred: repo.listDeferred(),
        runEpoch,
        progressOf,
      });
    },
    history() {
      return repo.listHistory();
    },
  };
}
