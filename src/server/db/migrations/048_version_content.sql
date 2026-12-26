CREATE INDEX idx_version_content ON work_version(content_key, work_id, source) WHERE content_key IS NOT NULL;
