import { OPEN_FAILURE_TASK_STATES } from './failure-target.js';
import { crawlFailureCards } from '../notifications/cards.js';

const STATE_MARKS = OPEN_FAILURE_TASK_STATES.map(() => '?').join(', ');

// 增量维护仍开放的抓取失败链：只增量扫描新增 failure/recovery 事件并按 PRAGMA data_version
// 与开放任务指纹按需重算，避免高频轮询 /api/notifications 与 /api/artist-panel 反复全扫与 JSON.parse。
export function createOpenFailureIndex(db) {
  const dataVersionStmt = db.prepare('PRAGMA data_version');
  const deltaEventsStmt = db.prepare(
    `SELECT id, task_id, ts, kind, detail_json
       FROM crawl_task_event
      WHERE id > ? AND kind IN ('failure', 'recovery')
      ORDER BY id`,
  );
  const openTaskFpStmt = db.prepare(
    `SELECT COUNT(*) AS c,
            COALESCE(SUM(id), 0) AS s,
            COALESCE(SUM(id * CASE status
              WHEN 'queued' THEN 1
              WHEN 'running' THEN 2
              WHEN 'yielding' THEN 3
              WHEN 'failed_retryable' THEN 4
              WHEN 'failed_terminal' THEN 5
              ELSE 0 END), 0) AS st,
            (SELECT COUNT(*) FROM artist) AS ac
       FROM crawl_task
      WHERE status IN (${STATE_MARKS})`,
  );
  const openTasksStmt = db.prepare(
    `SELECT t.id AS taskId, t.artist_id AS artistId, t.status
       FROM crawl_task t
       JOIN artist a ON a.id = t.artist_id
      WHERE t.status IN (${STATE_MARKS})
      ORDER BY t.id`,
  );

  // @state-holder incremental open-failure projection cursor and versioned snapshot cache.
  let cursor = 0;
  const openByTask = new Map();
  let lastVersion = -1;
  let lastFp = null;
  let cachedChains = null;
  let cachedCards = null;
  let cachedByArtist = null;

  function dataVersion() {
    return dataVersionStmt.get().data_version;
  }

  function sync() {
    const version = dataVersion();
    if (version === lastVersion && cachedChains !== null) return;

    const newEvents = deltaEventsStmt.all(cursor);
    for (const row of newEvents) {
      if (row.kind === 'recovery') {
        openByTask.delete(row.task_id);
      } else {
        let list = openByTask.get(row.task_id);
        if (!list) {
          list = [];
          openByTask.set(row.task_id, list);
        }
        list.push({
          ts: row.ts,
          kind: 'failure',
          detail: row.detail_json === null ? null : JSON.parse(row.detail_json),
        });
      }
      cursor = row.id;
    }

    const r = openTaskFpStmt.get(...OPEN_FAILURE_TASK_STATES);
    const fp = `${cursor}:${r.c}:${r.s}:${r.st}:${r.ac}`;
    lastVersion = version;
    if (fp === lastFp && cachedChains !== null) return;

    const chains = [];
    for (const row of openTasksStmt.all(...OPEN_FAILURE_TASK_STATES)) {
      const events = openByTask.get(row.taskId);
      if (events && events.length > 0) {
        chains.push({ taskId: row.taskId, artistId: row.artistId, status: row.status, events });
      }
    }
    cachedChains = chains;
    cachedCards = null;
    cachedByArtist = null;
    lastFp = fp;
  }

  return {
    dataVersion,
    fingerprint() {
      sync();
      return lastFp;
    },
    failureCards() {
      sync();
      cachedCards ??= crawlFailureCards(cachedChains);
      return cachedCards;
    },
    byArtist() {
      sync();
      cachedByArtist ??= Map.groupBy(cachedChains, (chain) => chain.artistId);
      return cachedByArtist;
    },
  };
}
