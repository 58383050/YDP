-- 问题：按画师跨轮查已发布作品与查待发布分组原先均从 crawl_round CROSS JOIN 全表扫 2.4 万轮，单次同步阻塞主线程超 100ms 并卡死相似度准入队列；
-- 补齐 (artist_id, release_state, round_id, id) 复合索引与 gate_pending 部分覆盖索引，直接从 crawl_work 范围定位。
CREATE INDEX IF NOT EXISTS idx_crawl_work_artist_release
  ON crawl_work (artist_id, release_state, round_id, id);

CREATE INDEX IF NOT EXISTS idx_crawl_work_gate_pending
  ON crawl_work (round_id, artist_id)
  WHERE release_state = 'gate_pending';
