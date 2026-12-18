CREATE INDEX idx_crawl_failure_chain ON crawl_task_event(task_id, id)
WHERE kind IN ('failure','recovery');
