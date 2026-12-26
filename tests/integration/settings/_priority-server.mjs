// 通用黑盒优先级端点夹具（零 src/server/*.js 内部导入）。
import { startServer } from '../../helpers/server-contract.mjs';

export const PRIORITIES_PATH = '/api/settings/source-priorities';

export async function startPriorityServer(t, options = {}) {
  const ctx = await startServer(t, { prefix: 'r275-priority-', ...options });
  return {
    url: `${ctx.baseUrl}${PRIORITIES_PATH}`,
    baseUrl: ctx.baseUrl,
    request: ctx.request,
    openDb: ctx.openDb,
    restart: ctx.restart,
    close: () => ctx.cleanup(),
  };
}
