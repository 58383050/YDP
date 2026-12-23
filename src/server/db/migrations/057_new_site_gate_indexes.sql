-- 057: 新站相似度门控既有已发布作品按画师覆盖索引，消除 crawl_work 全表扫描与临时去重排序。
CREATE INDEX IF NOT EXISTS idx_crawl_work_existing_artist
  ON crawl_work (artist_id, work_id, source, initial_site, release_state)
  WHERE initial_site = 0 AND release_state IN ('released', 'partial_released');
