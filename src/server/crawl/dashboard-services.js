// S04 仪表盘只读服务唯一装配点（M4 任务内页 + M5 成果内页）。
// main.js 只接线，不铺开两段同源参数；两页共用同一 crawl 仓储、轮次快照与身份域只读对象。
// 依赖单向：本文件只调用域内工厂（task-routes / results-routes），不反向 import identity。
import { createTaskServices } from './task-routes.js';
import { createResultsServices } from './results-routes.js';

export function createDashboardServices({ db, repository, listVersions, identity, clock, onPrefUpdated }) {
  return [
    {
      method: 'GET',
      path: '/api/dashboard/overview',
      handler() {
        const counts = repository.countTasksByStatus([
          'queued', 'running', 'yielding', 'done', 'failed_retryable', 'failed_terminal',
        ]);
        return {
          managed: identity.listFetchScope().length,
          tasks: Object.values(counts).reduce((total, n) => total + n, 0),
          queued: counts.queued,
          running: counts.running,
          yielding: counts.yielding,
          done: counts.done,
          failed: counts.failed_retryable + counts.failed_terminal,
          asOf: clock(),
        };
      },
    },
    // M4：GET /api/dashboard/tasks*（272/278—330）＋ 014 UI 偏好读写面。
    ...createTaskServices({
      db,
      repository,
      listVersions,
      artistName: (id) => identity.currentName(id),
      // 139/140/141（F-08）：生产任务详情必须接真实画师账号行，否则逐 UID 状态恒空、
      // 有 UID 的画师被误判为 no_uid。身份域只经本组合根注入，本文件不 import identity。
      accountsOf: (artistId) => identity.listAccounts(artistId),
      clock,
      onPrefUpdated,
    }),
    // M5：GET /api/dashboard/results（331—455；先筛后分页唯一出口）。
    ...createResultsServices({ db, repository, listVersions, identity }),
  ];
}
