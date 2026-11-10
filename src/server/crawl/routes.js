// B04 §5.1 POST /api/crawl/rescan（seq 625 CR 半区；seq 624/627）。
// 画师列表右键确认后提交全量重扫：只写 rescan_queue（唯一队列存储），无取消排队入口
// （627 负向——本文件无取消端点，取消语义也不存在任何路由形态）。
// 范围门槛（624）：只允许对已管理的画师（绑定即入抓取集合，identity 只读经组合根注入）。
// 路由只做解包与调用，不写判定（§3.2）；本文件不做任何出网与轮次/调度判定。
export function createCrawlRoutes({ queue, isManaged }) {
  return [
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
