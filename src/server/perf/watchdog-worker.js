import fs from 'node:fs';
import path from 'node:path';
import inspector from 'node:inspector';
import { performance } from 'node:perf_hooks';
import { workerData } from 'node:worker_threads';
import { safeDetail, sanitizeLocation } from './redact.js';
import {
  createSharedViews,
  readSharedSnapshot,
  I64_HEARTBEAT_AT,
  I64_STALL_STARTED_AT,
  I64_STALL_COUNT,
  I32_STOP_FLAG,
  I32_STALL_FLAG,
} from './watchdog-protocol.js';

const {
  sab,
  dir,
  file,
  thresholdMs,
  checkIntervalMs,
  repeatIntervalMs,
  profileWindowMs,
  profileTimeoutMs,
  sampleStack,
  maxBytes,
  keepFiles,
  pid,
} = workerData;

const views = createSharedViews(sab);
let inStall = false;
let lastReportAt = 0;
let sampling = false;
let rotationSeq = 900_000;

function cleanupFiles() {
  try {
    const names = fs.readdirSync(dir).filter(name => /^runtime-\d+-\d+\.ndjson$/.test(name));
    if (names.length <= keepFiles) return;
    names.sort();
    for (const name of names.slice(0, names.length - keepFiles)) {
      fs.rmSync(path.join(dir, name), { force: true });
    }
  } catch {
    // Best-effort log rotation cleanup inside watchdog worker.
  }
}

function appendRow(row) {
  try {
    fs.mkdirSync(dir, { recursive: true });
    const text = `${JSON.stringify(row)}\n`;
    let size = 0;
    try {
      size = fs.statSync(file).size;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    if (size > 0 && size + Buffer.byteLength(text) > maxBytes) {
      const rotated = path.join(dir, `runtime-${Date.now()}-${rotationSeq++}.ndjson`);
      fs.renameSync(file, rotated);
      cleanupFiles();
    }
    fs.appendFileSync(file, text, 'utf8');
  } catch {
    // Watchdog logging must never crash the host process.
  }
}

function extractHotStacks(profile) {
  const nodes = Array.isArray(profile?.nodes) ? profile.nodes : [];
  if (nodes.length === 0) return { totalHits: 0, stacks: [] };
  const byId = new Map();
  const parentOf = new Map();
  let totalHits = 0;
  for (const node of nodes) {
    byId.set(node.id, node);
    totalHits += node.hitCount || 0;
    if (Array.isArray(node.children)) {
      for (const childId of node.children) parentOf.set(childId, node.id);
    }
  }
  const hotNodes = nodes
    .filter(node => (node.hitCount || 0) > 0 && node.callFrame?.functionName !== '(idle)')
    .sort((a, b) => (b.hitCount || 0) - (a.hitCount || 0))
    .slice(0, 6);

  const stacks = hotNodes.map(node => {
    const frames = [];
    let current = node;
    let guard = 0;
    while (current && guard < 24) {
      guard += 1;
      const frame = current.callFrame || {};
      const fnName = frame.functionName || '(anonymous)';
      if (fnName !== '(root)') {
        frames.push({
          fn: fnName,
          url: sanitizeLocation(frame.url || ''),
          line: typeof frame.lineNumber === 'number' && frame.lineNumber >= 0 ? frame.lineNumber + 1 : 0,
          col: typeof frame.columnNumber === 'number' && frame.columnNumber >= 0 ? frame.columnNumber + 1 : 0,
        });
      }
      const parentId = parentOf.get(current.id);
      current = parentId == null ? null : byId.get(parentId);
    }
    return { hits: node.hitCount || 0, frames };
  });
  return { totalHits, stacks };
}

function captureMainThreadStacks() {
  if (!sampleStack) {
    return Promise.resolve({ status: 'disabled', totalHits: 0, stacks: [] });
  }
  return new Promise(resolve => {
    let settled = false;
    let session = null;
    let sampleTimer = null;
    let timeoutTimer = null;

    const finish = result => {
      if (settled) return;
      settled = true;
      if (sampleTimer) clearTimeout(sampleTimer);
      if (timeoutTimer) clearTimeout(timeoutTimer);
      try {
        session?.disconnect();
      } catch {
        // Ignore disconnect error on timeout/shutdown.
      }
      resolve(result);
    };

    timeoutTimer = setTimeout(() => {
      finish({ status: 'timeout', totalHits: 0, stacks: [] });
    }, profileTimeoutMs);

    try {
      session = new inspector.Session();
      session.connectToMainThread();
      session.post('Profiler.enable', enableErr => {
        if (settled) return;
        if (enableErr) {
          finish({ status: 'error', error: enableErr.message, totalHits: 0, stacks: [] });
          return;
        }
        session.post('Profiler.setSamplingInterval', { interval: 5000 }, () => {
          if (settled) return;
          session.post('Profiler.start', startErr => {
            if (settled) return;
            if (startErr) {
              finish({ status: 'error', error: startErr.message, totalHits: 0, stacks: [] });
              return;
            }
            sampleTimer = setTimeout(() => {
              if (settled) return;
              session.post('Profiler.stop', (stopErr, data) => {
                if (settled) return;
                if (stopErr) {
                  finish({ status: 'error', error: stopErr.message, totalHits: 0, stacks: [] });
                  return;
                }
                const extracted = extractHotStacks(data?.profile);
                session.post('Profiler.disable', () => {
                  finish({ status: 'ok', ...extracted });
                });
              });
            }, profileWindowMs);
          });
        });
      });
    } catch (error) {
      finish({ status: 'error', error: error?.message || 'profiler_failed', totalHits: 0, stacks: [] });
    }
  });
}

async function emitStallSnapshot(now, blockedMs, isFirst) {
  const stallStartedAt = isFirst
    ? now - blockedMs
    : Number(Atomics.load(views.i64, I64_STALL_STARTED_AT)) || (now - blockedMs);
  if (isFirst) {
    Atomics.store(views.i64, I64_STALL_STARTED_AT, BigInt(stallStartedAt));
    Atomics.store(views.i64, I64_STALL_COUNT, 0n);
    Atomics.store(views.i32, I32_STALL_FLAG, 1);
  }
  const stallSeq = Number(Atomics.add(views.i64, I64_STALL_COUNT, 1n) + 1n);
  const context = readSharedSnapshot(views);
  const stackResult = await captureMainThreadStacks();
  if (Atomics.load(views.i32, I32_STOP_FLAG) === 1) return;

  const reportAt = Date.now();
  const currentHeartbeat = Number(Atomics.load(views.i64, I64_HEARTBEAT_AT));
  const stillBlockedMs = Math.max(blockedMs, reportAt - currentHeartbeat);
  const refreshElapsed = items => (Array.isArray(items)
    ? items.map(item => (typeof item?.startedAt === 'number'
      ? { ...item, elapsedMs: Math.max(0, reportAt - item.startedAt) }
      : item))
    : []);
  const asyncContext = context?.asyncContext && typeof context.asyncContext.startedAt === 'number'
    ? { ...context.asyncContext, elapsedMs: Math.max(0, reportAt - context.asyncContext.startedAt) }
    : (context?.asyncContext ?? null);
  const row = {
    at: reportAt,
    monoMs: performance.now(),
    pid,
    level: 'warn',
    event: 'stall.snapshot',
    detail: safeDetail({
      reason: 'watchdog-event-loop-stall',
      phase: isFirst ? 'detected' : 'ongoing',
      source: 'watchdog',
      blockedMs: stillBlockedMs,
      thresholdMs,
      stallStartedAt,
      stallSnapshotSeq: stallSeq,
      queueDepth: context?.queueDepth ?? null,
      dropped: context?.dropped ?? null,
      memory: process.memoryUsage(),
      activeRequestCount: context?.activeRequestCount ?? 0,
      activeRequests: refreshElapsed(context?.activeRequests),
      activeTaskCount: context?.activeTaskCount ?? 0,
      activeTasks: refreshElapsed(context?.activeTasks),
      queues: context?.queues ?? null,
      recentEvents: context?.recentEvents ?? [],
      asyncContext,
      callStacks: stackResult.stacks,
      stackCapture: {
        status: stackResult.status,
        totalHits: stackResult.totalHits,
        ...(stackResult.error ? { error: stackResult.error } : {}),
      },
    }),
  };
  appendRow(row);
}

function scheduleCheck() {
  if (Atomics.load(views.i32, I32_STOP_FLAG) === 1) return;
  setTimeout(tick, checkIntervalMs);
}

async function tick() {
  if (Atomics.load(views.i32, I32_STOP_FLAG) === 1) return;
  const now = Date.now();
  const lastBeat = Number(Atomics.load(views.i64, I64_HEARTBEAT_AT));
  const blockedMs = Math.max(0, now - lastBeat);

  if (blockedMs < thresholdMs) {
    inStall = false;
    lastReportAt = 0;
    scheduleCheck();
    return;
  }

  if (!sampling && (!inStall || now - lastReportAt >= repeatIntervalMs)) {
    const isFirst = !inStall;
    inStall = true;
    lastReportAt = now;
    sampling = true;
    try {
      await emitStallSnapshot(now, blockedMs, isFirst);
    } finally {
      sampling = false;
    }
  }
  scheduleCheck();
}

scheduleCheck();
