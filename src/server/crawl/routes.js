// B04 §5.1 POST /api/crawl/rescan（seq 625 CR 半区；seq 624/627）。
// 画师列表右键确认后提交全量重扫：只写 rescan_queue（唯一队列存储），无取消排队入口
// （627 负向——本文件无取消端点，取消语义也不存在任何路由形态）。
// 范围门槛（624）：只允许对已管理的画师（绑定即入抓取集合，identity 只读经组合根注入）。
// B04 M3 §5.1 增两 GET 只读端点（212—247 / 134/263/268）：取数唯一出处＝port-observer
// 聚合视图（port-observer-query.js）；S04 只读纪律（§5.3）——本文件 dashboard 端点全部
// GET、无探活/重试/切换/清理任何写路径（集成断言枚举 0 命中）。
// 路由只做解包与调用，不写判定（§3.2）；本文件不做任何出网与轮次/调度判定。
import { setImmediate as yieldTurn } from 'node:timers/promises';

export function createCrawlRoutes({ queue, isManaged, observer = null }) {
  const snapshots = new Map();
  function readPorts({ req } = {}) {
    const selected = req?.headers['x-event-ports'];
    if (!snapshots.has(selected)) {
      const eventPorts = selected == null ? null : new Set(selected.split(',').filter(Boolean).map(Number));
      snapshots.set(selected, yieldTurn().then(() => observer.portsView({ eventPorts }))
        .finally(() => snapshots.delete(selected)));
    }
    return snapshots.get(selected);
  }
  const dashboardRoutes = observer == null
    ? []
    : [
        {
          method: 'GET',
          path: '/api/dashboard/ports',
          compress: true,
          handler: readPorts,
        },
        {
          method: 'GET',
          path: '/api/dashboard/runtime',
          handler: () => observer.runtimeView(),
        },
      ];
  return [
    ...dashboardRoutes,
    {
      method: 'POST',
      path: '/api/crawl/rescan',
      handler: ({ body }) => {
        const artistId = Number(body?.artistId);
        if (!Number.isInteger(artistId) || artistId <= 0) {
          const err = new Error('invalid_artist');
          err.status = 400;
          throw err;
        }
        if (!isManaged(artistId)) {
          const err = new Error('artist_not_managed');
          err.status = 400;
          throw err;
        }
        const { entry, merged } = queue.submit(artistId);
        // 627：无取消排队入口——响应只含排队事实，无任何取消凭据/句柄。
        return { queued: true, merged, entryId: entry.id };
      },
    },
  ];
}
