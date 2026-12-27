-- Exclude running heartbeats from the panel aggregate index.
CREATE INDEX idx_done_task_time ON crawl_task(status, updated_at) WHERE status = 'done';

DROP INDEX idx_crawl_work_owner;
CREATE INDEX idx_crawl_work_owner ON crawl_work(work_id, id, artist_id);

CREATE INDEX idx_album_pages ON work_source(source, source_pid, image_count);
