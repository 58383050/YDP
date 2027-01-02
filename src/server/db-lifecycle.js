import fs from 'node:fs';
import { Worker, workerData, parentPort } from 'node:worker_threads';
import { enqueueMaintenance, openDatabase } from './db.js';

function fingerprint(file) {
  const stat = fs.statSync(file, { bigint: true });
  return [stat.dev, stat.ino, stat.birthtimeNs, stat.size, stat.mtimeNs, stat.ctimeNs].join('/') + '\n';
}

// @state-holder One-shot receipt for the closed SQLite file, consumed before journal replay.
export function consumeCleanExit(file) {
  const marker = file + '.clean';
  let saved;
  try {
    saved = fs.readFileSync(marker, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
  fs.unlinkSync(marker);
  return fs.existsSync(file) && !fs.existsSync(file + '-journal')
    && !fs.statSync(file + '-wal', { throwIfNoEntry: false })?.size
    && saved === fingerprint(file);
}

// Only the drained /api/exit path can certify a session. A pinned snapshot,
// failed checkpoint or unfinished verification leaves the next boot dirty.
export function closeDatabase(file, db, verified) {
  try {
    db.exec('PRAGMA busy_timeout = 0');
    const result = db.prepare('PRAGMA wal_checkpoint(TRUNCATE)').get();
    db.close();
    if (verified && result.busy === 0 && result.log === 0) {
      fs.writeFileSync(file + '.clean', fingerprint(file), { flag: 'wx', flush: true });
    }
  } catch (error) {
    console.error('Database shutdown incomplete', error);
  }
}

export const WAL_TRUNCATE_THRESHOLD_BYTES = 128 * 1024 * 1024;
export const WAL_CHECKPOINT_BUSY_TIMEOUT_MS = 50;
// 问题：后台读快照耗时常超 50ms，固定 50ms busy_timeout 会导致高 WAL 下 TRUNCATE 连续 busy=1 饿死；
// Worker 侧在连续 busy 时指数抬高截断等待上限至 1000ms（不阻塞主事件循环），成功后立即回落。
export const WAL_MAX_TRUNCATE_BUSY_TIMEOUT_MS = 1000;

export function walBackpressureDelayMs(
  file,
  { thresholdBytes = WAL_TRUNCATE_THRESHOLD_BYTES, backpressureMs = 500, paceMs = 25 } = {},
) {
  if (!file || file === ':memory:') return 0;
  const size = fs.statSync(file + '-wal', { throwIfNoEntry: false })?.size ?? 0;
  return size > thresholdBytes ? backpressureMs : paceMs;
}

export function checkpointWalOnConnection(
  db,
  file,
  {
    truncateThresholdBytes = WAL_TRUNCATE_THRESHOLD_BYTES,
    busyTimeoutMs = WAL_CHECKPOINT_BUSY_TIMEOUT_MS,
  } = {},
) {
  if (!file || file === ':memory:') return { skipped: true, mode: null, busy: 0, log: 0, checkpointed: 0 };
  const size = fs.statSync(file + '-wal', { throwIfNoEntry: false })?.size ?? 0;
  if (!size) return { skipped: true, mode: null, busy: 0, log: 0, checkpointed: 0 };
  const prevTimeout = db.prepare('PRAGMA busy_timeout').get().timeout;
  const clampedBusy = Math.max(0, Math.trunc(busyTimeoutMs));
  try {
    if (size > truncateThresholdBytes) {
      db.exec(`PRAGMA busy_timeout = ${clampedBusy}`);
      const res = db.prepare('PRAGMA wal_checkpoint(TRUNCATE)').get();
      return { skipped: false, mode: 'TRUNCATE', ...res };
    }
    db.exec('PRAGMA busy_timeout = 0');
    const { busy, log, checkpointed } = db.prepare('PRAGMA wal_checkpoint(PASSIVE)').get();
    const limit = db.prepare('PRAGMA journal_size_limit').get().journal_size_limit;
    if (!busy && log === checkpointed && size > limit) {
      db.exec(`PRAGMA busy_timeout = ${clampedBusy}`);
      const res = db.prepare('PRAGMA wal_checkpoint(TRUNCATE)').get();
      return { skipped: false, mode: 'TRUNCATE', ...res };
    }
    return { skipped: false, mode: 'PASSIVE', busy, log, checkpointed };
  } finally {
    try { db.exec(`PRAGMA busy_timeout = ${prevTimeout}`); } catch { /* ignore if closed */ }
  }
}

export function checkpointWalStep(
  file,
  options = {},
) {
  if (!file || file === ':memory:') return { skipped: true, mode: null, busy: 0, log: 0, checkpointed: 0 };
  const size = fs.statSync(file + '-wal', { throwIfNoEntry: false })?.size ?? 0;
  if (!size) return { skipped: true, mode: null, busy: 0, log: 0, checkpointed: 0 };
  let db;
  try {
    db = openDatabase(file);
    return checkpointWalOnConnection(db, file, options);
  } finally {
    db?.close();
  }
}

// 问题：主线程写连接默认 wal_autocheckpoint=1000 且 maintainWal 原直接在主线程执行 PRAGMA wal_checkpoint(TRUNCATE)，
// 高负载 WAL 超过 128MB 时每次截断同步刷盘阻塞事件循环 500–1000ms；
// 改为关闭主连接自动检查点，仍经 enqueueMaintenance 拿到独占维护窗口防饿死，但把实际 checkpoint 放进 Worker 线程执行。
export function maintainWal(
  file,
  signal,
  db = null,
  {
    intervalMs = 2000,
    highWalIntervalMs = 1000,
    truncateThresholdBytes = WAL_TRUNCATE_THRESHOLD_BYTES,
    busyTimeoutMs = WAL_CHECKPOINT_BUSY_TIMEOUT_MS,
    maxTruncateBusyTimeoutMs = WAL_MAX_TRUNCATE_BUSY_TIMEOUT_MS,
    onCheckpoint = null,
  } = {},
) {
  if (db) {
    if (!file || file === ':memory:') return;
    let stopped = Boolean(signal?.aborted);
    let timer = null;
    let seq = 0;
    let busyStreak = 0;
    const inflight = new Map();
    const checkpointOptions = { truncateThresholdBytes, busyTimeoutMs };
    const maxBusyMs = Math.max(busyTimeoutMs, Math.trunc(maxTruncateBusyTimeoutMs));
    try { db.exec('PRAGMA wal_autocheckpoint = 0'); } catch { /* ignore if closed */ }
    const worker = new Worker(new URL(import.meta.url), {
      workerData: { walCoordinated: file, options: checkpointOptions },
    });
    const settleAll = (error = null) => {
      for (const [, waiter] of inflight) {
        if (error) waiter.reject(error);
        else waiter.resolve(null);
      }
      inflight.clear();
    };
    worker.on('message', (msg) => {
      const waiter = inflight.get(msg?.id);
      if (!waiter) return;
      inflight.delete(msg.id);
      if (msg.ok) waiter.resolve(msg.result);
      else waiter.reject(new Error(msg.error || 'WAL checkpoint worker error'));
    });
    worker.on('error', (error) => {
      settleAll(error);
      if (!stopped) console.error('WAL maintenance worker failed', error);
    });
    worker.on('exit', () => settleAll());
    worker.unref();

    const runOffThread = (effectiveBusyMs) => {
      if (stopped) return Promise.resolve(null);
      const id = ++seq;
      const waiter = Promise.withResolvers();
      inflight.set(id, waiter);
      worker.postMessage({ type: 'checkpoint', id, busyTimeoutMs: effectiveBusyMs });
      return waiter.promise;
    };
    const schedule = (ms) => {
      if (stopped) return;
      timer = setTimeout(run, ms);
      timer.unref?.();
    };
    const run = async () => {
      if (stopped) return;
      let nextMs = intervalMs;
      try {
        const size = fs.statSync(file + '-wal', { throwIfNoEntry: false })?.size ?? 0;
        if (size > 0) {
          const effectiveBusyMs = size > truncateThresholdBytes && busyStreak > 0
            ? Math.min(maxBusyMs, busyTimeoutMs * (2 ** busyStreak))
            : busyTimeoutMs;
          const result = await enqueueMaintenance(db, () => (stopped ? null : runOffThread(effectiveBusyMs)));
          const after = fs.statSync(file + '-wal', { throwIfNoEntry: false })?.size ?? 0;
          if (result?.mode === 'TRUNCATE' && result.busy && after > truncateThresholdBytes) {
            busyStreak = Math.min(busyStreak + 1, 6);
          } else {
            busyStreak = 0;
          }
          onCheckpoint?.({ ...result, busyTimeoutMs: effectiveBusyMs, walAfter: after });
          if (after > 64 * 1024 * 1024) nextMs = highWalIntervalMs;
        } else {
          busyStreak = 0;
        }
      } catch (error) {
        if (!stopped) console.error('WAL checkpoint failed', error);
      }
      schedule(nextMs);
    };
    signal?.addEventListener('abort', () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      settleAll();
      try { worker.postMessage({ type: 'stop' }); } catch { /* ignore */ }
      try { db.exec('PRAGMA wal_autocheckpoint = 1000'); } catch { /* ignore if closed */ }
    }, { once: true });
    schedule(intervalMs);
    return;
  }
  const worker = new Worker(new URL(import.meta.url), { workerData: { maintainWal: file } });
  worker.on('error', error => console.error('WAL maintenance failed', error));
  signal.addEventListener('abort', () => worker.postMessage('stop'), { once: true });
  worker.unref();
}

if (workerData?.walCoordinated) {
  const { walCoordinated: file, options } = workerData;
  // 每次 checkpointWalStep 都在 finally 关闭独立连接，不在 Windows 上残留写句柄。
  parentPort.on('message', (msg) => {
    if (msg?.type === 'stop') {
      parentPort.close();
      return;
    }
    if (msg?.type !== 'checkpoint') return;
    try {
      const stepOptions = msg.busyTimeoutMs != null ? { ...options, busyTimeoutMs: msg.busyTimeoutMs } : options;
      const result = checkpointWalStep(file, stepOptions);
      parentPort.postMessage({ id: msg.id, ok: true, result });
    } catch (error) {
      parentPort.postMessage({ id: msg.id, ok: false, error: error?.message ?? String(error) });
    }
  });
}

if (workerData?.maintainWal) {
  const file = workerData.maintainWal;
  // Do not retain a writable Windows handle across shutdown: last-write
  // timestamps may only become final when the last writer closes.
  let stopped = false;
  let timer = null;
  const run = () => {
    if (stopped) return;
    try {
      checkpointWalStep(file);
    } catch (error) {
      console.error('WAL checkpoint failed', error);
    }
    if (!stopped) timer = setTimeout(run, 1000);
  };
  timer = setTimeout(run, 1000);
  parentPort.once('message', () => {
    stopped = true;
    if (timer) clearTimeout(timer);
  });
}
