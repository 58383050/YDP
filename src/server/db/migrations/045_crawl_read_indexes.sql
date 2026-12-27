CREATE INDEX idx_version_work ON work_version(work_id);
CREATE INDEX idx_version_source ON work_version(source, source_pid);
CREATE INDEX idx_crawl_work_owner ON crawl_work(work_id);
CREATE INDEX idx_observation_collection ON port_observation(json_extract(detail_json, '$.collectionId'), ts);
CREATE INDEX idx_observation_node ON port_observation(port) WHERE node_ref IS NOT NULL;
CREATE INDEX idx_observation_exit ON port_observation(port, json_extract(detail_json, '$.collectionId'), ts)
  WHERE kind = 'exit-check';
CREATE INDEX idx_observation_conflict ON port_observation(port, json_extract(detail_json, '$.collectionId'))
  WHERE verified = 0 AND exit_ip IS NOT NULL AND json_extract(detail_json, '$.conflictWith') IS NOT NULL;
