-- 问题：画师侧栏读面 createArtistCrawlRead 每次刷新均在 rescans 回表扫描 2.2 万次并在 success 中经 idx_crawl_task_event_task_ts 穿扫 153 万条无关事件与实时 json_extract，单次耗时 1.3s 并堵死同 worker 上的 /api/notifications；
-- 补齐针对 full_history / 非 done 任务及三类事件的部分覆盖索引，使两段查询均走纯覆盖索引定位。
CREATE INDEX IF NOT EXISTS idx_crawl_task_full_history_artist_round
  ON crawl_task (artist_id, round_id, id DESC)
  WHERE scope = 'full_history';

CREATE INDEX IF NOT EXISTS idx_crawl_task_not_done_artist_round
  ON crawl_task (artist_id, round_id)
  WHERE status != 'done';

CREATE INDEX IF NOT EXISTS idx_crawl_task_event_source_fetched
  ON crawl_task_event (task_id)
  WHERE kind = 'source_fetched';

CREATE INDEX IF NOT EXISTS idx_crawl_task_event_page_facts_pending
  ON crawl_task_event (task_id, id, json_extract(detail_json, '$.workId'))
  WHERE kind = 'page_facts_pending';

CREATE INDEX IF NOT EXISTS idx_crawl_task_event_page_facts_known
  ON crawl_task_event (task_id, json_extract(detail_json, '$.workId'), id)
  WHERE kind = 'page_facts_known';
