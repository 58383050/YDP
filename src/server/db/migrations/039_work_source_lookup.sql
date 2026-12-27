-- 109: waterfall reads sources by work, in rowid order, on the HTTP thread.
CREATE INDEX idx_work_source_work ON work_source(work_id);
