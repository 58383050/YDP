CREATE INDEX idx_pair_identity ON crawl_task_event(
  json_extract(detail_json, '$.source'), json_extract(detail_json, '$.sourcePid'), id DESC
) WHERE kind = 'pair';
