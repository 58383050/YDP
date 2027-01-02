import { OPEN_FAILURE_TASK_STATES } from './failure-target.js';
import { crawlFailureCards } from '../notifications/cards.js';

const OPEN_FAILURE_SET = new Set(OPEN_FAILURE_TASK_STATES);
const NON_RETRYABLE_STATES = OPEN_FAILURE_TASK_STATES.filter((s) => s !== 'failed_retryable');
const NON_RETRYABLE_MARKS = NON_RETRYABLE_STATES.map(() => '?').join(', ');

// 问题：原先每次任意 crawl_task 状态变化都会触发 openTaskFpStmt 失效并全量扫 13.1 万条开放任务再重算全部 2.38 万条失败链（单次 598ms），
// 同时导致 panel-worker 侧栏缓存频繁失效；改为仅按非 failed_retryable/done 轻量指纹增量跟踪 openByTask 中的任务，并按 artistId 分区重算失败卡。
export function createOpenFailureIndex(db) {
  const dataVersionStmt = db.prepare('PRAGMA data_version');
  const eventTail = db.prepare('SELECT COALESCE(MAX(id), 0) AS id FROM crawl_task_event');
  const deltaEventsStmt = db.prepare(
    `SELECT id, task_id, ts, kind, detail_json
       FROM crawl_task_event
      WHERE id > ? AND kind IN ('failure', 'recovery')
      ORDER BY id`,
  );
  const taskByIdStmt = db.prepare('SELECT id AS taskId, artist_id AS artistId, status FROM crawl_task WHERE id = ?');
  const allArtistsStmt = db.prepare('SELECT id FROM artist');
  const artistFpStmt = db.prepare('SELECT COUNT(*) AS c, COALESCE(SUM(id), 0) AS s FROM artist');
  const totalTasksStmt = db.prepare('SELECT COUNT(*) AS c FROM crawl_task');
  const nonRetryableFpStmt = db.prepare(
    `SELECT COUNT(*) AS c,
            COALESCE(SUM(id), 0) AS s,
            COALESCE(SUM(id * CASE status
              WHEN 'queued' THEN 1
              WHEN 'running' THEN 2
              WHEN 'yielding' THEN 3
              WHEN 'failed_terminal' THEN 4
              ELSE 0 END), 0) AS st
       FROM crawl_task
      WHERE status IN (${NON_RETRYABLE_MARKS})`,
  );
  const nonRetryableTasksStmt = db.prepare(
    `SELECT id AS taskId, artist_id AS artistId, status
       FROM crawl_task
      WHERE status IN (${NON_RETRYABLE_MARKS})`,
  );
  const doneFpStmt = db.prepare(
    "SELECT COUNT(*) AS c, COALESCE(SUM(id), 0) AS s FROM crawl_task WHERE status = 'done'",
  );
  const doneTasksStmt = db.prepare("SELECT id FROM crawl_task WHERE status = 'done'");

  // @state-holder incremental open-failure projection cursor, per-task meta, and per-artist materialized views.
  let initialized = false;
  let cursor = 0;
  let lastVersion = -1;
  let revision = 0;
  let lastNonRetryableFp = null;
  let lastDoneFp = null;
  let lastArtistFp = null;
  let lastTaskCount = -1;

  const openByTask = new Map();
  const taskMeta = new Map();
  const tasksByArtist = new Map();
  const nonRetryableTracked = new Set();
  const doneTracked = new Set();
  let artistIds = new Set();
  const chainsByArtist = new Map();
  const cardsByArtist = new Map();
  let cachedCards = null;

  function dataVersion() {
    return dataVersionStmt.get().data_version;
  }

  function removeTaskFromArtist(artistId, taskId) {
    const set = tasksByArtist.get(artistId);
    if (!set) return;
    set.delete(taskId);
    if (set.size === 0) tasksByArtist.delete(artistId);
  }

  function addTaskToArtist(artistId, taskId) {
    let set = tasksByArtist.get(artistId);
    if (!set) {
      set = new Set();
      tasksByArtist.set(artistId, set);
    }
    set.add(taskId);
  }

  function setTaskMeta(taskId, row, dirtyArtists) {
    const prev = taskMeta.get(taskId);
    if (!row) {
      if (!prev) return;
      dirtyArtists.add(prev.artistId);
      removeTaskFromArtist(prev.artistId, taskId);
      taskMeta.delete(taskId);
      nonRetryableTracked.delete(taskId);
      doneTracked.delete(taskId);
      return;
    }
    if (prev && prev.artistId === row.artistId && prev.status === row.status) return;
    if (prev) {
      dirtyArtists.add(prev.artistId);
      if (prev.artistId !== row.artistId) removeTaskFromArtist(prev.artistId, taskId);
    }
    taskMeta.set(taskId, { artistId: row.artistId, status: row.status });
    addTaskToArtist(row.artistId, taskId);
    if (row.status === 'done') {
      doneTracked.add(taskId);
      nonRetryableTracked.delete(taskId);
    } else if (row.status === 'failed_retryable') {
      doneTracked.delete(taskId);
      nonRetryableTracked.delete(taskId);
    } else if (OPEN_FAILURE_SET.has(row.status)) {
      nonRetryableTracked.add(taskId);
      doneTracked.delete(taskId);
    } else {
      nonRetryableTracked.delete(taskId);
      doneTracked.delete(taskId);
    }
    dirtyArtists.add(row.artistId);
  }

  function fpOf(stmt, args = []) {
    const r = stmt.get(...args);
    return `${r.c}:${r.s}:${r.st ?? 0}`;
  }

  function rebuildArtists(dirtyArtists) {
    if (dirtyArtists.size === 0) return;
    for (const artistId of dirtyArtists) {
      if (!artistIds.has(artistId)) {
        chainsByArtist.delete(artistId);
        cardsByArtist.delete(artistId);
        continue;
      }
      const taskSet = tasksByArtist.get(artistId);
      if (!taskSet || taskSet.size === 0) {
        chainsByArtist.delete(artistId);
        cardsByArtist.delete(artistId);
        continue;
      }
      const chains = [];
      for (const taskId of taskSet) {
        const meta = taskMeta.get(taskId);
        const events = openByTask.get(taskId);
        if (meta && OPEN_FAILURE_SET.has(meta.status) && events && events.length > 0) {
          chains.push({ taskId, artistId, status: meta.status, events });
        }
      }
      if (chains.length === 0) {
        chainsByArtist.delete(artistId);
        cardsByArtist.delete(artistId);
      } else {
        chains.sort((a, b) => a.taskId - b.taskId);
        chainsByArtist.set(artistId, chains);
        cardsByArtist.set(artistId, crawlFailureCards(chains));
      }
    }
    cachedCards = null;
    revision += 1;
  }

  function sync() {
    const version = dataVersion();
    if (initialized && version === lastVersion) return;

    const dirtyArtists = new Set();
    const tail = eventTail.get().id;
    const newEvents = tail > cursor ? deltaEventsStmt.all(cursor) : [];
    const newlyFailedTasks = new Set();
    for (const row of newEvents) {
      if (row.kind === 'recovery') {
        openByTask.delete(row.task_id);
        newlyFailedTasks.delete(row.task_id);
        setTaskMeta(row.task_id, null, dirtyArtists);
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
        newlyFailedTasks.add(row.task_id);
      }
    }
    cursor = tail;

    if (!initialized) {
      artistIds = new Set(allArtistsStmt.all().map((r) => r.id));
      for (const taskId of openByTask.keys()) {
        const row = taskByIdStmt.get(taskId) ?? null;
        setTaskMeta(taskId, row, dirtyArtists);
      }
      lastNonRetryableFp = fpOf(nonRetryableFpStmt, NON_RETRYABLE_STATES);
      lastDoneFp = fpOf(doneFpStmt);
      lastArtistFp = fpOf(artistFpStmt);
      lastTaskCount = totalTasksStmt.get().c;
      lastVersion = version;
      initialized = true;
      rebuildArtists(dirtyArtists);
      if (revision === 0) revision = 1;
      return;
    }

    for (const taskId of newlyFailedTasks) {
      const row = taskByIdStmt.get(taskId) ?? null;
      setTaskMeta(taskId, row, dirtyArtists);
      if (row) dirtyArtists.add(row.artistId);
    }

    const artistFp = fpOf(artistFpStmt);
    if (artistFp !== lastArtistFp) {
      const nextArtists = new Set(allArtistsStmt.all().map((r) => r.id));
      for (const id of artistIds) if (!nextArtists.has(id)) dirtyArtists.add(id);
      for (const id of nextArtists) if (!artistIds.has(id)) dirtyArtists.add(id);
      artistIds = nextArtists;
      lastArtistFp = artistFp;
    }

    const nonRetryableFp = fpOf(nonRetryableFpStmt, NON_RETRYABLE_STATES);
    if (nonRetryableFp !== lastNonRetryableFp) {
      const seen = new Set();
      for (const row of nonRetryableTasksStmt.all(...NON_RETRYABLE_STATES)) {
        if (!openByTask.has(row.taskId)) continue;
        seen.add(row.taskId);
        setTaskMeta(row.taskId, row, dirtyArtists);
      }
      for (const taskId of [...nonRetryableTracked]) {
        if (!seen.has(taskId)) {
          setTaskMeta(taskId, taskByIdStmt.get(taskId) ?? null, dirtyArtists);
        }
      }
      lastNonRetryableFp = nonRetryableFp;
    }

    const doneFp = fpOf(doneFpStmt);
    if (doneFp !== lastDoneFp) {
      const seenDone = new Set();
      for (const { id } of doneTasksStmt.all()) {
        if (!openByTask.has(id)) continue;
        seenDone.add(id);
        const prev = taskMeta.get(id);
        if (!prev || prev.status !== 'done') {
          setTaskMeta(id, prev ? { taskId: id, artistId: prev.artistId, status: 'done' } : (taskByIdStmt.get(id) ?? null), dirtyArtists);
        }
      }
      for (const taskId of [...doneTracked]) {
        if (!seenDone.has(taskId)) {
          setTaskMeta(taskId, taskByIdStmt.get(taskId) ?? null, dirtyArtists);
        }
      }
      lastDoneFp = doneFp;
    }

    const taskCount = totalTasksStmt.get().c;
    if (taskCount < lastTaskCount) {
      for (const taskId of [...taskMeta.keys()]) {
        const row = taskByIdStmt.get(taskId) ?? null;
        if (!row) setTaskMeta(taskId, null, dirtyArtists);
      }
    }
    lastTaskCount = taskCount;
    lastVersion = version;

    rebuildArtists(dirtyArtists);
  }

  return {
    dataVersion,
    fingerprint() {
      sync();
      return `v:${revision}`;
    },
    failureCards() {
      sync();
      if (!cachedCards) {
        const merged = new Map();
        for (const artistCards of cardsByArtist.values()) {
          for (const [key, value] of artistCards) merged.set(key, value);
        }
        cachedCards = merged;
      }
      return cachedCards;
    },
    byArtist() {
      sync();
      return chainsByArtist;
    },
  };
}
