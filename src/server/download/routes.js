// /api/download*（708/712/717/718）：请求、运行面板、管理历史；无批量、无暂停/取消入口。
import { badRequest } from '../errors.js';

export function createDownloadRoutes({ service }) {
  return [
    {
      method: 'POST',
      path: '/api/download/request',
      handler: async ({ body }) => {
        const result = await service.requestCard(body ?? {});
        if (!result.accepted) {
          throw badRequest(result.reason);
        }
        return result;
      },
    },
    {
      method: 'POST',
      path: '/api/download/stop',
      handler: ({ body }) => {
        const taskId = Number(body?.taskId);
        if (!Number.isInteger(taskId) || taskId <= 0) throw badRequest('invalid_task_id');
        return service.stopTask(taskId);
      },
    },
    {
      method: 'GET',
      path: '/api/download/panel',
      handler: () => service.panel(),
    },
    {
      method: 'GET',
      path: '/api/download/history',
      handler: () => ({ items: service.history() }),
    },
  ];
}
