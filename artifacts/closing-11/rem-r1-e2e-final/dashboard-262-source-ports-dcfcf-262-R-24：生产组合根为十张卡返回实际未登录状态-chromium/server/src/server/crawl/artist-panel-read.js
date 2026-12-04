const TASK_STATES = Object.freeze({
  queued: 'queued',
  running: 'scanning',
  yielding: 'queued',
  failed_retryable: 'retrying',
  failed_terminal: 'failed',
});

export function createArtistCrawlRead(db) {
  const rescans = db.prepare(
    `SELECT q.id AS queueId, q.status AS queueStatus, t.id, t.status, t.fail_count
       FROM rescan_queue q
       LEFT JOIN crawl_task t ON t.id = (
         SELECT task.id FROM rescan_execution_round x
         JOIN crawl_task task ON task.round_id = x.round_id AND task.artist_id = q.artist_id
         WHERE x.rescan_id = q.id AND task.scope = 'full_history'
         ORDER BY task.id DESC LIMIT 1
       )
      WHERE q.artist_id = ? AND q.status != 'done' ORDER BY q.id`,
  );
  const success = db.prepare(
    `SELECT MAX(t.updated_at) AS lastSuccessAt
       FROM crawl_task t
      WHERE t.artist_id = ? AND t.status = 'done'
        AND EXISTS (SELECT 1 FROM crawl_task_event e WHERE e.task_id = t.id AND e.kind = 'source_fetched')
        AND NOT EXISTS (
          SELECT 1 FROM crawl_task other
           WHERE other.round_id = t.round_id AND other.artist_id = t.artist_id AND other.status != 'done'
        )
        AND NOT EXISTS (
          SELECT 1 FROM crawl_task_event pending JOIN crawl_task other ON other.id = pending.task_id
           WHERE other.round_id = t.round_id AND other.artist_id = t.artist_id
             AND pending.kind = 'page_facts_pending'
             AND NOT EXISTS (
               SELECT 1 FROM crawl_task_event recovered
                WHERE recovered.task_id = pending.task_id AND recovered.kind = 'page_facts_known'
                  AND recovered.id > pending.id
                  AND json_extract(recovered.detail_json, '$.workId') = json_extract(pending.detail_json, '$.workId')
             )
        )`,
  );

  return (artistId) => {
    const tasks = rescans.all(artistId).flatMap(({ queueId, queueStatus, id, status, fail_count: failures }) => {
      const state = status === 'failed_terminal' && failures > 1
        ? 'retry_failed' : TASK_STATES[status ?? queueStatus];
      return state ? [{ id, queueId, state }] : [];
    });
    return { tasks, lastSuccessAt: success.get(artistId).lastSuccessAt };
  };
}
