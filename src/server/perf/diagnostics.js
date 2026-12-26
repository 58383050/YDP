import fs from 'node:fs/promises';
import path from 'node:path';
import { monitorEventLoopDelay, performance } from 'node:perf_hooks';
import { safeDetail } from './redact.js';
import { createDiagnosticContext } from './context.js';
import { createStallWatchdog } from './watchdog.js';

const MAX_QUEUE = 2048;
const MAX_BYTES = 4 * 1024 * 1024;
const KEEP_FILES = 5;
const SAMPLE_EVERY = 16;
const LOOP_SAMPLE_MS = 10_000;

export function createPerformanceDiagnostics({
  dataDir,
  clock = Date.now,
  observe = true,
  watchdog = null,
} = {}) {
  const dir = path.join(dataDir, 'perf-diagnostics');
  const file = path.join(dir, 'runtime.ndjson');
  const queue = [];
  // @state-holder desktopTrace — one launch per server, including the batch file.
  const started = new Date(clock());
  function desktopTime(value) {
    const parts = value?.trim().split(/[:.,]/).map(Number);
    if (parts?.length !== 4 || !parts.every(Number.isFinite)) return null;
    const [h, m, s, cs] = parts;
    const date = new Date(started);
    date.setHours(h, m, s, cs * 10);
    if (date > started) date.setDate(date.getDate() - 1);
    return date.getTime();
  }
  const entry = desktopTime(process.env.R275_LAUNCH_CLOCK);
  const built = desktopTime(process.env.R275_BUILD_CLOCK);
  const marks = new Set();
  function desktop(stage) {
    if (entry == null || built == null || marks.has(stage)) return;
    marks.add(stage);
    record('desktop.' + stage, {
      entry,
      action: process.env.R275_BUILD_ACTION,
      buildMs: built - entry,
      elapsedMs: clock() - entry,
    });
  }

  let writing = null;
  let ready = null;
  let bytes = 0;
  let sequence = 0;
  let requestCount = 0;
  let dropped = 0;
  let stallWatchdog = null;

  const context = createDiagnosticContext({
    clock,
    onChange: () => stallWatchdog?.syncContext({ forceProviders: false }),
  });

  const histogram = observe ? monitorEventLoopDelay({ resolution: 20 }) : null;
  let timer = null;
  function scheduleSample() {
    if (!histogram) return;
    timer = setTimeout(() => {
      sampleEventLoop();
      scheduleSample();
    }, LOOP_SAMPLE_MS);
    timer.unref?.();
  }
  scheduleSample();
  histogram?.enable();

  const watchdogEnabled = watchdog !== false && (observe || Boolean(watchdog));
  if (watchdogEnabled) {
    const opts = typeof watchdog === 'object' && watchdog !== null ? watchdog : {};
    stallWatchdog = createStallWatchdog({
      ...opts,
      dir,
      file,
      maxBytes: MAX_BYTES,
      keepFiles: KEEP_FILES,
      getSnapshot: ({ forceProviders = false } = {}) => {
        const snap = context.capture({ forceProviders, queueDepth: queue.length, dropped });
        context.clearDirty();
        return snap;
      },
      shouldPublish: () => context.isDirty(),
      onRecover: ({ blockedMs, stallStartedAt, stallSnapshots }) => {
        snapshot('watchdog-event-loop-recovered', {
          phase: 'recovered',
          source: 'main',
          blockedMs,
          stallStartedAt,
          stallSnapshots,
        });
      },
    });
  }

  async function prepare() {
    if (!ready) {
      ready = fs.mkdir(dir, { recursive: true }).then(async () => {
        try { bytes = (await fs.stat(file)).size; } catch (error) {
          if (error.code !== 'ENOENT') throw error;
        }
        await cleanup();
      });
    }
    return ready;
  }

  async function cleanup() {
    const names = (await fs.readdir(dir)).filter(name => /^runtime-\d+-\d+\.ndjson$/.test(name));
    if (names.length <= KEEP_FILES) return;
    names.sort();
    await Promise.all(names.slice(0, names.length - KEEP_FILES).map(name => fs.rm(path.join(dir, name), { force: true })));
  }

  async function rotate() {
    if (bytes === 0) return;
    const rotated = path.join(dir, `runtime-${clock()}-${sequence++}.ndjson`);
    await fs.rename(file, rotated);
    bytes = 0;
    await cleanup();
  }

  async function writeLoop() {
    await prepare();
    while (queue.length) {
      const batch = queue.splice(0, 64);
      const text = batch.map(row => `${JSON.stringify(row)}\n`).join('');
      if (bytes + Buffer.byteLength(text) > MAX_BYTES) await rotate();
      await fs.appendFile(file, text, 'utf8');
      bytes += Buffer.byteLength(text);
    }
  }

  function schedule() {
    if (writing) return;
    writing = writeLoop().catch(() => { dropped += queue.length; queue.length = 0; })
      .finally(() => { writing = null; if (queue.length) schedule(); });
  }

  function record(event, detail = null, level = 'info') {
    if (queue.length >= MAX_QUEUE) {
      dropped += 1;
      return false;
    }
    queue.push({ at: clock(), monoMs: performance.now(), pid: process.pid, level, event, detail: safeDetail(detail) });
    schedule();
    return true;
  }

  function sampleEventLoop() {
    if (!histogram) return;
    const stats = {
      meanMs: histogram.mean / 1e6,
      p99Ms: histogram.percentile(99) / 1e6,
      maxMs: histogram.max / 1e6,
    };
    record('event-loop.sample', {
      ...stats,
      dropped,
    });
    if (stats.maxMs >= 250 || stats.p99Ms >= 100) snapshot('event-loop-delay', stats);
    histogram.reset();
  }

  function requestStart(method, pathname) {
    const startedAt = performance.now();
    const sampled = requestCount++ % SAMPLE_EVERY === 0;
    const finishContext = context.startRequest(method, pathname);
    return (statusCode = 0) => {
      const durationMs = performance.now() - startedAt;
      finishContext(statusCode, durationMs);
      if (statusCode === 200 && pathname === '/api/waterfall') desktop('waterfall');
      if (sampled || durationMs >= 100 || statusCode >= 400) {
        record('http.request', { method, pathname, statusCode, durationMs });
      }
    };
  }

  function runInContext(meta, fn) {
    return context.runInContext(meta, fn);
  }

  function scheduleEvent(queueName, action, detail = null) {
    const extra = safeDetail(detail);
    context.recordEvent(queueName, action, extra);
    record('scheduler.event', { queue: queueName, action, ...(extra && typeof extra === 'object' ? extra : {}) });
  }

  function registerContextProvider(name, reader) {
    context.registerProvider(name, reader);
    stallWatchdog?.syncContext({ forceProviders: false });
  }

  function snapshot(reason, detail = null) {
    const captured = context.capture({ forceProviders: true, queueDepth: queue.length, dropped });
    record('stall.snapshot', {
      reason,
      queueDepth: queue.length,
      dropped,
      memory: process.memoryUsage(),
      activeRequestCount: captured.activeRequestCount,
      activeRequests: captured.activeRequests,
      activeTaskCount: captured.activeTaskCount,
      activeTasks: captured.activeTasks,
      queues: captured.queues,
      recentEvents: captured.recentEvents,
      asyncContext: captured.asyncContext,
      detail,
    }, 'warn');
  }

  async function close() {
    if (timer) clearTimeout(timer);
    histogram?.disable();
    await stallWatchdog?.close();
    if (queue.length) schedule();
    await writing;
  }

  return {
    record,
    desktop,
    requestStart,
    runInContext,
    scheduleEvent,
    registerContextProvider,
    snapshot,
    close,
    flush: () => writing ?? Promise.resolve(),
    stats: () => ({ queued: queue.length, dropped, bytes }),
  };
}
