ALTER TABLE work_source ADD COLUMN parent_id TEXT;
ALTER TABLE work_source ADD COLUMN has_children INTEGER;
ALTER TABLE work_source ADD COLUMN image_count INTEGER;
CREATE INDEX work_source_children ON work_source(source, parent_id, source_pid) WHERE parent_id IS NOT NULL;
