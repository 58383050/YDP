import { Worker } from 'node:worker_threads';
import {
  createSharedViews,
  writeSharedSnapshot,
  I64_HEARTBEAT_AT,
  I64_STALL_STARTED_AT,
  I64_STALL_COUNT,
  I64_LAST_ACTIVITY_AT,
  I32_STOP_FLAG,
  I32_STALL_FLAG,
} from './watchdog-protocol.js';

const DEFAULT_THRESHOLD_MS = 2000;
const DEFAULT_HEARTBEAT_MS = 250;
const DEFAULT_REPEAT_MS = 15_000;
const DEFAULT_PROFILE_WINDOW_MS = 180;
const DEFAULT_PROFILE_TIMEOUT_MS = 1000;

export function createStallWatchdog({
  dir,
  file,
  thresholdMs = DEFAULT_THRESHOLD_MS,
  heartbeatMs = DEFAULT_HEARTBEAT_MS,
  checkIntervalMs = null,
  repeatIntervalMs = DEFAULT_REPEAT_MS,
  profileWindowMs = DEFAULT_PROFILE_WINDOW_MS,
  profileTimeoutMs = DEFAULT_PROFILE_TIMEOUT_MS,
  sampleStack = true,
  maxBytes = 4 * 1024 * 1024,
  keepFiles = 5,
  getSnapshot,
  shouldPublish,
  onRecover,
}) {
  // @state-holder perfWatchdog — one off-thread event-loop stall monitor and
  // lock-free SharedArrayBuffer per diagnostics instance.
  const views = createSharedViews();
  const effectiveCheckMs = checkIntervalMs ?? Math.min(500, Math.max(40, Math.floor(thresholdMs / 4)));
  const effectiveHeartbeatMs = Math.min(heartbeatMs, Math.max(25, Math.floor(thresholdMs / 4)));
  let closed = false;
  let timer = null;
  let worker = null;

  const now0 = Date.now();
  Atomics.store(views.i64, I64_HEARTBEAT_AT, BigInt(now0));
  Atomics.store(views.i64, I64_LAST_ACTIVITY_AT, BigInt(now0));

  function syncContext({ forceProviders = false } = {}) {
    if (closed) return;
    try {
      const snapshot = getSnapshot({ forceProviders });
      writeSharedSnapshot(views, snapshot);
      Atomics.store(views.i64, I64_LAST_ACTIVITY_AT, BigInt(Date.now()));
    } catch {
      // Never impact main-thread work if snapshot encoding fails.
    }
  }

  syncContext({ forceProviders: false });

  try {
    worker = new Worker(new URL('./watchdog-worker.js', import.meta.url), {
      workerData: {
        sab: views.sab,
        dir,
        file,
        thresholdMs,
        checkIntervalMs: effectiveCheckMs,
        repeatIntervalMs,
        profileWindowMs,
        profileTimeoutMs,
        sampleStack,
        maxBytes,
        keepFiles,
        pid: process.pid,
      },
    });
    worker.unref();
    worker.on('error', () => {
      // Diagnostics watchdog failures must remain silent and non-fatal.
    });
  } catch {
    worker = null;
  }

  function beat() {
    if (closed) return;
    const now = Date.now();
    if (Atomics.load(views.i32, I32_STALL_FLAG) === 1) {
      const stallStartedAt = Number(Atomics.load(views.i64, I64_STALL_STARTED_AT));
      const stallSnapshots = Number(Atomics.load(views.i64, I64_STALL_COUNT));
      Atomics.store(views.i32, I32_STALL_FLAG, 0);
      Atomics.store(views.i64, I64_STALL_STARTED_AT, 0n);
      Atomics.store(views.i64, I64_STALL_COUNT, 0n);
      const blockedMs = stallStartedAt > 0 ? Math.max(0, now - stallStartedAt) : 0;
      onRecover?.({ blockedMs, stallStartedAt, stallSnapshots });
    }
    Atomics.store(views.i64, I64_HEARTBEAT_AT, BigInt(now));
    if (shouldPublish?.()) syncContext({ forceProviders: false });
    scheduleBeat();
  }

  function scheduleBeat() {
    if (closed) return;
    timer = setTimeout(beat, effectiveHeartbeatMs);
    timer.unref?.();
  }
  scheduleBeat();

  async function close() {
    if (closed) return;
    closed = true;
    if (timer) clearTimeout(timer);
    timer = null;
    Atomics.store(views.i32, I32_STOP_FLAG, 1);
    const activeWorker = worker;
    worker = null;
    if (activeWorker) {
      try {
        await activeWorker.terminate();
      } catch {
        // Worker may have already exited.
      }
    }
  }

  return { syncContext, close };
}
