ALTER TABLE crawl_work ADD COLUMN initial_site INTEGER NOT NULL DEFAULT 0;
ALTER TABLE crawl_work ADD COLUMN released_at INTEGER;

CREATE INDEX idx_crawl_work_new_site
  ON crawl_work (artist_id, released_at)
  WHERE initial_site = 1 AND release_state IN ('released', 'partial_released') AND released_at IS NOT NULL;

CREATE INDEX idx_crawl_work_new_site_pending
  ON crawl_work (artist_id)
  WHERE initial_site = 1 AND release_state IN ('candidate', 'gate_pending');

CREATE TABLE artist_new_site_ack (
  artist_id INTEGER PRIMARY KEY,
  ack_released_at INTEGER NOT NULL
);
