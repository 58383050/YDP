// 历史存量数据一次性去重回补（仅执行一次，跑完即止，不常驻轮询）：
// 唯一写者＝work_dedup_backfill_state（059）。全部判定与落库复用现有权威实现：
//   Phase 1 (md5_backfill)        ：在盘无损原图真实 MD5 回填（content-key-backfill.js）
//   Phase 2 (backlink_backfill)   ：历史 G/R34 Pixiv _pN 与非 Pixiv 一手回链页级归同（dedup-backfill-backlinks.js）
//   Phase 3 (strong_dup_backfill) ：历史已完成 similarity_pair 跨平台强同图补算（dedup-reconciler.js）
// 调度铁律：低优先级分批让出事件循环，支持断点续跑与勾选画师优先；三阶段完成后启动 O(1) 跳过。
import { setImmediate as yieldTurn } from 'node:timers/promises';
import { enqueueWrite } from '../db.js';
import { platformsDisjoint } from './dedup-sets.js';
import { createBacklinkBackfiller } from './dedup-backfill-backlinks.js';

const PHASES = Object.freeze(['md5_backfill', 'backlink_backfill', 'strong_dup_backfill']);
const MD5_BATCH = 64;
const BACKLINK_BATCH = 128;
const PAIR_BATCH = 512;

async function yieldLowPriority(signal, yieldMs) {
  if (signal?.aborted) return;
  if (yieldMs > 0) {
    await new Promise((resolve) => {
      const onAbort = () => {
        clearTimeout(timer);
        resolve();
      };
      const timer = setTimeout(() => {
        signal?.removeEventListener('abort', onAbort);
        resolve();
      }, yieldMs);
      timer.unref?.();
      signal?.addEventListener('abort', onAbort, { once: true });
    });
    return;
  }
  await yieldTurn();
}

export function createHistoricalDedupBackfill({
  db,
  dedupStore,
  reconciler,
  contentKeyBackfill,
  listSelection = () => [],
  factsOf = null,
  isCoverConnected = null,
  isPaused = () => false,
  clock = Date.now,
  yieldMs = 16,
}) {
  const backlinks = createBacklinkBackfiller({ db, dedupStore, reconciler });
  // @state-holder dedup-backfill-active — single-flight guard for the one-time historical dedup backfill.
  let activeRun = null;

  const doneCountStmt = db.prepare(
    "SELECT COUNT(*) AS n FROM work_dedup_backfill_state WHERE status = 'done' AND phase IN ('md5_backfill', 'backlink_backfill', 'strong_dup_backfill')",
  );
  const readPhaseStmt = db.prepare(
    'SELECT phase, status, cursor_id AS cursorId, sub_cursor_id AS subCursorId, processed FROM work_dedup_backfill_state WHERE phase = ?',
  );
  const savePhaseStmt = db.prepare(
    `INSERT INTO work_dedup_backfill_state (phase, status, cursor_id, sub_cursor_id, processed, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(phase) DO UPDATE SET
       status = excluded.status,
       cursor_id = excluded.cursor_id,
       sub_cursor_id = excluded.sub_cursor_id,
       processed = excluded.processed,
       updated_at = excluded.updated_at`,
  );

  const md5BatchStmt = db.prepare(
    `SELECT lf.id AS fileId, lf.artist_id AS artistId, lf.rel_path AS relPath,
            lf.content_key AS contentKey, lf.version_id AS versionId,
            wv.work_id AS workId, wv.source, wv.source_pid AS sourcePid, wv.page_key AS pageKey
       FROM local_file lf
       JOIN work_version wv ON wv.id = lf.version_id
      WHERE lf.id > ?
        AND lf.present = 1
        AND lf.content_key IS NOT NULL
        AND lf.content_key != ''
        AND wv.content_key IS NULL
      ORDER BY lf.id
      LIMIT ?`,
  );
  const latestTaskByPathStmt = db.prepare(
    `SELECT lossy FROM download_task
      WHERE artist_id = ? AND target_rel_path = ? AND status = 'completed'
      ORDER BY id DESC LIMIT 1`,
  );
  const latestTaskByVersionStmt = db.prepare(
    `SELECT lossy FROM download_task
      WHERE artist_id = ? AND version_id = ? AND status = 'completed'
      ORDER BY id DESC LIMIT 1`,
  );
  const backlinkBatchStmt = db.prepare(
    `SELECT id, work_id AS workId, source, source_pid AS sourcePid, origin_url AS originUrl
       FROM work_source
      WHERE id > ?
        AND source != 'P'
        AND origin_url IS NOT NULL
        AND status != 'unavailable_confirmed'
      ORDER BY id
      LIMIT ?`,
  );
  const listArtistsFromStmt = db.prepare('SELECT id FROM artist WHERE id >= ? ORDER BY id');
  const pairChunkStmt = db.prepare(
    `SELECT rowid AS rowId, work_id AS workId, page_key AS pageKey,
            peer_work_id AS peerWorkId, peer_page_key AS peerPageKey,
            pair_state AS pairState, pair_result AS pairResult
       FROM similarity_pair
      WHERE artist_id = ? AND rowid > ?
      ORDER BY rowid
      LIMIT ?`,
  );

  function isComplete() {
    return (doneCountStmt.get()?.n ?? 0) >= PHASES.length;
  }

  function loadPhase(phase) {
    return readPhaseStmt.get(phase) ?? { phase, status: 'pending', cursorId: 0, subCursorId: 0, processed: 0 };
  }

  function savePhase(phase, { status, cursorId, subCursorId = 0, processed }) {
    return enqueueWrite(db, () => savePhaseStmt.run(phase, status, cursorId, subCursorId, processed, clock()));
  }

  function stopped(signal) {
    return Boolean(signal?.aborted || isPaused());
  }

  function isLossyFile(row) {
    const byPath = latestTaskByPathStmt.get(row.artistId, row.relPath);
    if (byPath != null) return byPath.lossy === 1;
    const byVer = latestTaskByVersionStmt.get(row.artistId, row.versionId);
    return byVer?.lossy === 1;
  }

  async function runMd5Phase(signal) {
    const state = loadPhase('md5_backfill');
    if (state.status === 'done') return true;
    let cursorId = state.cursorId;
    let processed = state.processed;
    for (;;) {
      if (stopped(signal)) return false;
      const batch = md5BatchStmt.all(cursorId, MD5_BATCH);
      if (batch.length === 0) {
        await savePhase('md5_backfill', { status: 'done', cursorId, processed });
        return true;
      }
      for (const row of batch) {
        if (stopped(signal)) {
          await savePhase('md5_backfill', { status: 'running', cursorId, processed });
          return false;
        }
        contentKeyBackfill.backfill({
          versionId: row.versionId,
          workId: row.workId,
          source: row.source,
          sourcePid: row.sourcePid,
          pageKey: row.pageKey,
          contentKey: row.contentKey,
          artistId: row.artistId,
          lossy: isLossyFile(row) ? 1 : 0,
        });
        cursorId = row.fileId;
        processed += 1;
      }
      await savePhase('md5_backfill', { status: 'running', cursorId, processed });
      await yieldLowPriority(signal, yieldMs);
    }
  }

  async function runBacklinkPhase(signal) {
    const state = loadPhase('backlink_backfill');
    if (state.status === 'done') return true;
    let cursorId = state.cursorId;
    let processed = state.processed;
    const pass = backlinks.createPass();
    for (;;) {
      if (stopped(signal)) return false;
      const batch = backlinkBatchStmt.all(cursorId, BACKLINK_BATCH);
      if (batch.length === 0) {
        await savePhase('backlink_backfill', { status: 'done', cursorId, processed });
        return true;
      }
      pass.trimCaches();
      for (const row of batch) {
        if (stopped(signal)) {
          await savePhase('backlink_backfill', { status: 'running', cursorId, processed });
          return false;
        }
        pass.processRow(row);
        cursorId = row.id;
        processed += 1;
      }
      await savePhase('backlink_backfill', { status: 'running', cursorId, processed });
      await yieldLowPriority(signal, yieldMs);
    }
  }

  async function sweepArtistStrongDup(artistId, startRowId, { signal, persistCursor, stateRef }) {
    const platformCache = new Map();
    let afterRowId = startRowId;
    for (;;) {
      if (stopped(signal)) return false;
      const chunk = pairChunkStmt.all(artistId, afterRowId, PAIR_BATCH);
      if (chunk.length === 0) return true;
      const coverCache = new Map();
      for (const row of chunk) {
        if (stopped(signal)) {
          if (persistCursor) {
            await savePhase('strong_dup_backfill', {
              status: 'running', cursorId: artistId, subCursorId: afterRowId, processed: stateRef.processed,
            });
          }
          return false;
        }
        if (row.pairState !== 'completed' || row.pairResult !== 'match' || dedupStore.getDecision(row)) {
          afterRowId = row.rowId;
          continue;
        }
        const pA = reconciler.platformsOfPage(row.workId, row.pageKey, platformCache);
        const pB = reconciler.platformsOfPage(row.peerWorkId, row.peerPageKey, platformCache);
        // 严格同平台边界：零解码跳过，绝不走非 MD5 强同图合并。
        if (!platformsDisjoint(pA, pB)) {
          afterRowId = row.rowId;
          continue;
        }
        let facts;
        try {
          facts = await factsOf(row, coverCache);
        } catch {
          stateRef.hadDeferred = true;
          afterRowId = row.rowId;
          continue;
        }
        if (!facts || facts[0]?.coverState === 'pending' || facts[1]?.coverState === 'pending') {
          stateRef.hadDeferred = true;
          afterRowId = row.rowId;
          continue;
        }
        if (facts[0]?.coverState !== 'available' || facts[1]?.coverState !== 'available') {
          afterRowId = row.rowId;
          continue;
        }
        try {
          await reconciler.verifyPair(row, [facts[0].cover, facts[1].cover], { artistId, platformCache });
        } catch {
          // 单对封面解码失败不中断其余存量复核。
        }
        afterRowId = row.rowId;
        stateRef.processed += 1;
        if (persistCursor) {
          await savePhase('strong_dup_backfill', {
            status: 'running', cursorId: artistId, subCursorId: afterRowId, processed: stateRef.processed,
          });
        }
        await yieldLowPriority(signal, yieldMs);
      }
      afterRowId = chunk.at(-1).rowId;
      if (persistCursor) {
        await savePhase('strong_dup_backfill', {
          status: 'running', cursorId: artistId, subCursorId: afterRowId, processed: stateRef.processed,
        });
      }
      await yieldLowPriority(signal, yieldMs);
    }
  }

  async function runStrongDupPhase(signal) {
    const state = loadPhase('strong_dup_backfill');
    if (state.status === 'done') return true;
    if (!factsOf || (typeof isCoverConnected === 'function' && !isCoverConnected())) return false;
    const stateRef = { processed: state.processed, hadDeferred: false };

    const selected = [...new Set(listSelection?.() ?? [])];
    const sweptSelected = new Set();
    for (const artistId of selected) {
      if (artistId < state.cursorId) continue;
      const startRowId = artistId === state.cursorId ? state.subCursorId : 0;
      const ok = await sweepArtistStrongDup(artistId, startRowId, { signal, persistCursor: false, stateRef });
      if (!ok) {
        await savePhase('strong_dup_backfill', {
          status: 'running', cursorId: state.cursorId, subCursorId: state.subCursorId, processed: stateRef.processed,
        });
        return false;
      }
      sweptSelected.add(artistId);
    }

    const artists = listArtistsFromStmt.all(state.cursorId);
    for (const { id: artistId } of artists) {
      if (!sweptSelected.has(artistId)) {
        const startRowId = artistId === state.cursorId ? state.subCursorId : 0;
        const ok = await sweepArtistStrongDup(artistId, startRowId, { signal, persistCursor: true, stateRef });
        if (!ok) return false;
      }
      await savePhase('strong_dup_backfill', {
        status: 'running', cursorId: artistId + 1, subCursorId: 0, processed: stateRef.processed,
      });
    }

    if (stateRef.hadDeferred) {
      await savePhase('strong_dup_backfill', {
        status: 'running', cursorId: 0, subCursorId: 0, processed: stateRef.processed,
      });
      return false;
    }
    await savePhase('strong_dup_backfill', {
      status: 'done', cursorId: (artists.at(-1)?.id ?? state.cursorId) + 1, subCursorId: 0, processed: stateRef.processed,
    });
    return true;
  }

  async function execute(signal) {
    if (isComplete()) return { skipped: true, paused: false, done: true };
    if (stopped(signal)) return { skipped: false, paused: true, done: false };
    if (!await runMd5Phase(signal)) return { skipped: false, paused: Boolean(isPaused()), done: false };
    if (!await runBacklinkPhase(signal)) return { skipped: false, paused: Boolean(isPaused()), done: false };
    await runStrongDupPhase(signal);
    return { skipped: false, paused: Boolean(isPaused()), done: isComplete() };
  }

  function run({ signal } = {}) {
    if (isComplete()) return Promise.resolve({ skipped: true, paused: false, done: true });
    if (activeRun) return activeRun;
    activeRun = execute(signal).finally(() => {
      activeRun = null;
    });
    return activeRun;
  }

  return { run };
}
