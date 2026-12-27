CREATE INDEX IF NOT EXISTS idx_crawl_failure_event_id
  ON crawl_task_event(id)
  WHERE kind IN ('failure', 'recovery');
