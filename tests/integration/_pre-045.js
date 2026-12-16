export function dropCrawlReadIndexes(db) {
  db.exec(`DROP INDEX idx_version_work;
    DROP INDEX idx_version_source;
    DROP INDEX idx_version_content;
    DROP INDEX idx_crawl_work_owner;
    DROP INDEX idx_observation_collection;
    DROP INDEX idx_observation_node;
    DROP INDEX idx_observation_exit;
    DROP INDEX idx_observation_conflict;
    DROP INDEX idx_crawl_failure_chain;
    ALTER TABLE download_task DROP COLUMN source;`);
}
