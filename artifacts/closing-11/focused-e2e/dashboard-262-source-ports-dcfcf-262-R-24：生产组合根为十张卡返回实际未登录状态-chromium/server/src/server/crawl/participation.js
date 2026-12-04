// 015 crawl_participation 的唯一写者（341—347/362—364/383）：批次参与身份。
// 参与＝该画师在该批次确实对某来源发起过抓取（engine.executeTask 逐账号执行前登记）。
// 只存身份不存计数：新增数唯一权威＝crawl_work + counters.js（最高要求 5，同一事实单处表示）。
// 幂等：同批次同画师同来源重复执行只保留首次登记时刻（ON CONFLICT DO NOTHING）。
// 按表边界从 crawl/repository.js 拆出，repository 以展开合并保持单一读面（消费方零改动）。
export function createParticipation(db) {
  return {
    recordParticipation({ batchId, artistId, source, at }) {
      db.prepare(
        `INSERT INTO crawl_participation (batch_id, artist_id, source, first_at) VALUES (?, ?, ?, ?)
         ON CONFLICT (batch_id, artist_id, source) DO NOTHING`,
      ).run(batchId, artistId, source, at);
    },
    listParticipation(batchId) {
      return db
        .prepare(
          'SELECT batch_id, artist_id, source, first_at FROM crawl_participation WHERE batch_id = ? ORDER BY artist_id, source',
        )
        .all(batchId);
    },
  };
}
