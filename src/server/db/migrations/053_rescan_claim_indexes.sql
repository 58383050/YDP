-- 053: rescan 认领分页扫描与活跃增量过滤索引，避免全表扫描与临时排序。
CREATE INDEX IF NOT EXISTS idx_rescan_queue_queued_id
  ON rescan_queue (id, artist_id)
  WHERE status = 'queued';

CREATE INDEX IF NOT EXISTS idx_crawl_task_active_artist
  ON crawl_task (artist_id, round_id)
  WHERE status IN ('queued', 'running', 'yielding');

CREATE INDEX IF NOT EXISTS idx_rescan_execution_round_round
  ON rescan_execution_round (round_id);
