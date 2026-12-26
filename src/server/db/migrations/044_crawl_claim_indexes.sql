CREATE INDEX idx_crawl_claim ON crawl_task(tier, id, artist_id)
  WHERE status IN ('queued','yielding');
CREATE INDEX idx_crawl_work_release ON crawl_work(round_id, release_state, artist_id);
