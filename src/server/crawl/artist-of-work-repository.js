// B05 M5 作品登记归属读面（§5.1：artistOfWork 的唯一数据源）。
// 只回答一个问题：该作品登记在哪位画师名下（crawl_work 既有事实，不限发布状态）。
// 轮次关联、结算与补回查询归 round-read-repository.js——移走本模块，那些输出不受影响。
export function createArtistOfWorkRepository({ one }) {
  return {
    // 同一作品跨轮各行同画师，取最早一行（id 序＝登记序）。
    artistOfWork(workId) {
      const row = one('SELECT artist_id FROM crawl_work WHERE work_id = ? ORDER BY id LIMIT 1', workId);
      return row?.artist_id ?? null;
    },
  };
}
