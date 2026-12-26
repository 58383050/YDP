import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { once } from 'node:events';
import { performance } from 'node:perf_hooks';
import { createPerformanceDiagnostics } from '../../../src/server/perf/diagnostics.js';
import { attachServerContext } from '../../../src/server/perf/server-context.js';
import { createHandler } from '../../../src/server/http.js';
import { createCrawlEngineWiring } from '../../../src/server/wiring/crawl-engine.js';
import { setupCrawl } from '../crawl/_crawl-fixture.js';

async function readRows(dir) {
  let names = [];
  try {
    names = (await fs.readdir(path.join(dir, 'perf-diagnostics')))
      .filter(name => name.endsWith('.ndjson'));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
  const rows = [];
  for (const name of names) {
    const text = await fs.readFile(path.join(dir, 'perf-diagnostics', name), 'utf8');
    rows.push(...text.trim().split('\n').filter(Boolean).map(JSON.parse));
  }
  return rows;
}

async function waitFor(predicate, { timeoutMs = 4000, intervalMs = 40 } = {}) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const value = await predicate();
    if (value) return value;
    await new Promise(resolve => setTimeout(resolve, intervalMs));
  }
  return null;
}

function blockingDiagnosticSpin(durationMs) {
  const end = Date.now() + durationMs;
  let acc = 0;
  while (Date.now() < end) {
    acc += Math.sqrt(end);
  }
  return acc;
}

test('performance diagnostics are bounded, async and rotate retained NDJSON', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'r275-perf-log-'));
  const diagnostics = createPerformanceDiagnostics({ dataDir: dir, observe: false });
  t.after(async () => {
    await diagnostics.close();
    await fs.rm(dir, { recursive: true, force: true });
  });
  const started = performance.now();
  for (let i = 0; i < 5000; i += 1) diagnostics.record('scheduler.event', { queue: 'cover', i, text: 'x'.repeat(1800) });
  assert.ok(performance.now() - started < 500, 'recording must not wait for disk I/O');
  assert.ok(diagnostics.stats().queued <= 2048);
  await diagnostics.flush();
  const rows = await readRows(dir);
  assert.ok(rows.length <= 2048);
  assert.ok(rows.length > 0);
  assert.ok((await fs.readdir(path.join(dir, 'perf-diagnostics'))).length <= 6);
});

test('HTTP and detail scheduler events enter the same diagnostic stream', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'r275-perf-http-'));
  const diagnostics = createPerformanceDiagnostics({ dataDir: dir, observe: false });
  const routes = [{ method: 'GET', path: '/api/health', handler: () => ({ ok: true }) }];
  const server = http.createServer(createHandler({ routes, staticRoot: null, diagnostics }));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    server.close();
    await diagnostics.close();
    await fs.rm(dir, { recursive: true, force: true });
  });
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/health`);
  assert.equal(response.status, 200);
  diagnostics.scheduleEvent('detail', 'start', { workId: 7, token: 'secret-value' });
  diagnostics.snapshot('slow-request', { workId: 7 });
  await diagnostics.flush();
  const rows = await readRows(dir);
  assert.ok(rows.some(row => row.event === 'http.request' && row.detail.pathname === '/api/health'));
  assert.ok(rows.some(row => row.event === 'scheduler.event' && row.detail.queue === 'detail'));
  assert.ok(rows.some(row => row.event === 'stall.snapshot' && row.level === 'warn'));
  assert.equal(JSON.stringify(rows).includes('secret-value'), false);
});

test('watchdog captures active HTTP request, background tasks, queues and call stack during a real event-loop stall', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'r275-perf-watchdog-'));
  const diagnostics = createPerformanceDiagnostics({
    dataDir: dir,
    observe: false,
    watchdog: {
      thresholdMs: 180,
      heartbeatMs: 40,
      checkIntervalMs: 45,
      repeatIntervalMs: 5000,
      profileWindowMs: 120,
      profileTimeoutMs: 1200,
      sampleStack: true,
    },
  });
  diagnostics.registerContextProvider('rescanQueue', () => ({ queued: 3, running: 1, runningArtistIds: [42] }));
  diagnostics.registerContextProvider('coverQueue', () => ({ queued: 9, running: 2, retrying: 0 }));

  const routes = [{
    method: 'GET',
    path: '/api/stall-probe',
    handler() {
      diagnostics.scheduleEvent('rescan', 'submit', { artistId: 42, token: 'route-secret-token' });
      return diagnostics.runInContext({
        kind: 'task',
        name: 'startup.library_verify',
        detail: { artistId: 42, cookie: 'PHPSESSID=hidden-cookie' },
      }, function stallTaskBody() {
        blockingDiagnosticSpin(750);
        return { stalled: true };
      });
    },
  }];
  const server = http.createServer(createHandler({ routes, staticRoot: null, diagnostics }));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    server.close();
    await diagnostics.close();
    await fs.rm(dir, { recursive: true, force: true });
  });

  // Give the watchdog worker a brief moment to boot before inducing the synchronous block.
  await new Promise(resolve => setTimeout(resolve, 180));

  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/stall-probe`);
  assert.equal(response.status, 200);

  const detected = await waitFor(async () => {
    const rows = await readRows(dir);
    return rows.find(row => row.event === 'stall.snapshot' && row.detail?.source === 'watchdog' && row.detail?.phase === 'detected');
  });
  assert.ok(detected, 'watchdog must write a stall.snapshot while the main thread is blocked');
  assert.equal(detected.level, 'warn');
  assert.ok(detected.detail.blockedMs >= 180);
  assert.ok(
    detected.detail.activeRequests.some(req => req.method === 'GET' && req.pathname === '/api/stall-probe'),
    'stall.snapshot must include the active HTTP request',
  );
  assert.ok(
    detected.detail.activeTasks.some(task => task.name === 'startup.library_verify'),
    'stall.snapshot must include the active background task',
  );
  assert.equal(detected.detail.queues?.rescanQueue?.queued, 3);
  assert.equal(detected.detail.queues?.coverQueue?.running, 2);
  assert.ok(
    detected.detail.recentEvents.some(ev => ev.queue === 'rescan' && ev.action === 'submit'),
    'stall.snapshot must include recent scheduler breadcrumbs',
  );
  assert.equal(detected.detail.asyncContext?.name, 'startup.library_verify');
  assert.equal(detected.detail.stackCapture?.status, 'ok');
  assert.ok(Array.isArray(detected.detail.callStacks) && detected.detail.callStacks.length > 0);
  const allFrames = detected.detail.callStacks.flatMap(stack => stack.frames);
  assert.ok(
    allFrames.some(frame =>
      frame.url.includes('diagnostics.test.mjs')
      && frame.line > 0
      && ['blockingDiagnosticSpin', 'stallTaskBody', 'handler'].includes(frame.fn),
    ),
    `expected callStacks to capture blocking site in diagnostics.test.mjs, got: ${JSON.stringify(allFrames.slice(0, 10))}`,
  );

  const recovered = await waitFor(async () => {
    await diagnostics.flush();
    const rows = await readRows(dir);
    return rows.find(row => row.event === 'stall.snapshot' && row.detail?.detail?.phase === 'recovered');
  });
  assert.ok(recovered, 'main thread must emit a recovery stall.snapshot after unblocking');
  assert.ok(recovered.detail.detail.blockedMs >= 180);

  const serialized = JSON.stringify(await readRows(dir));
  assert.equal(serialized.includes('route-secret-token'), false);
  assert.equal(serialized.includes('hidden-cookie'), false);
});

test('diagnostics redact sensitive keys, inline tokens, URL credentials, and survive circular/throwing providers', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'r275-perf-redact-'));
  const diagnostics = createPerformanceDiagnostics({ dataDir: dir, observe: false });
  t.after(async () => {
    await diagnostics.close();
    await fs.rm(dir, { recursive: true, force: true });
  });

  const circular = {
    authorization: 'Bearer top-secret-bearer',
    proxyAuth: 'proxy-pass-999',
    nested: {
      note: 'url=https://alice:superpass@example.com/api?token=query-secret-1&safe=ok',
      header: 'cookie=sid-secret-2; api_key: key-secret-3',
      big: 12345678901234567890n,
      err: new Error('failed with Bearer err-secret-4'),
    },
  };
  circular.self = circular;

  diagnostics.registerContextProvider('brokenProvider', () => {
    throw new Error('provider failed token=provider-secret-5');
  });
  diagnostics.registerContextProvider('healthyProvider', () => ({
    queued: 2,
    apiKey: 'provider-key-6',
  }));

  await diagnostics.runInContext({
    kind: 'task',
    name: 'crawl.rescan_pump',
    detail: circular,
  }, async () => {
    diagnostics.snapshot('manual-check', circular);
  });
  await diagnostics.flush();

  const rows = await readRows(dir);
  const snap = rows.find(row => row.event === 'stall.snapshot' && row.detail.reason === 'manual-check');
  assert.ok(snap);
  assert.equal(snap.detail.detail.authorization, '[redacted]');
  assert.equal(snap.detail.detail.proxyAuth, '[redacted]');
  assert.equal(snap.detail.detail.self, '[circular]');
  assert.equal(snap.detail.detail.nested.big, '12345678901234567890');
  assert.equal(snap.detail.queues.healthyProvider.queued, 2);
  assert.equal(snap.detail.queues.healthyProvider.apiKey, '[redacted]');
  assert.ok(snap.detail.queues.brokenProvider.error.includes('[redacted]'));
  assert.equal(snap.detail.activeTasks.length, 1);
  assert.equal(snap.detail.activeTasks[0].name, 'crawl.rescan_pump');
  assert.equal(snap.detail.asyncContext.name, 'crawl.rescan_pump');

  const raw = JSON.stringify(rows);
  for (const secret of [
    'top-secret-bearer',
    'proxy-pass-999',
    'superpass',
    'query-secret-1',
    'sid-secret-2',
    'key-secret-3',
    'err-secret-4',
    'provider-secret-5',
    'provider-key-6',
  ]) {
    assert.equal(raw.includes(secret), false, `secret leaked: ${secret}`);
  }
});

test('attachServerContext registers live rescan, crawl, cover, detail, download and gate providers safely', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'r275-perf-server-ctx-'));
  const diagnostics = createPerformanceDiagnostics({ dataDir: dir, observe: false });
  t.after(async () => {
    await diagnostics.close();
    await fs.rm(dir, { recursive: true, force: true });
  });

  attachServerContext(diagnostics, {
    crawlRepo: {
      listRescanByStatus: () => [
        { artist_id: 11, status: 'running' },
        { artist_id: 12, status: 'queued' },
        { artist_id: 13, status: 'failed_retryable' },
      ],
      countTasksByStatus: () => ({ queued: 4, running: 1, yielding: 2 }),
    },
    coverConnection: {
      provider: { isConnected: () => true },
      queueStats: () => ({ queued: 5, running: 1, retrying: 1 }),
    },
    detailQueue: { status: () => ({ running: 1, waiting: 3 }) },
    download: { panel: () => ({ running: [{ id: 1 }], queued: [{ id: 2 }, { id: 3 }] }) },
    importDomain: { isImportPending: () => false },
    migration: { isSaveHeld: () => true },
  });

  diagnostics.snapshot('queue-check');
  await diagnostics.flush();
  const rows = await readRows(dir);
  const snap = rows.find(row => row.event === 'stall.snapshot' && row.detail.reason === 'queue-check');
  assert.ok(snap);
  assert.deepEqual(snap.detail.queues.rescanQueue, {
    queued: 1,
    running: 1,
    failedRetryable: 1,
    total: 3,
    runningArtistIds: [11],
  });
  assert.deepEqual(snap.detail.queues.crawlTasks, { queued: 4, running: 1, yielding: 2 });
  assert.deepEqual(snap.detail.queues.coverQueue, { queued: 5, running: 1, retrying: 1 });
  assert.deepEqual(snap.detail.queues.detailQueue, { running: 1, waiting: 3 });
  assert.deepEqual(snap.detail.queues.download, { running: 1, queued: 2 });
  assert.deepEqual(snap.detail.queues.gates, { importPending: false, saveHeld: true });
});

test('repeated crawl wakeups and rescan submissions keep tracked active tasks deduplicated', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'r275-perf-crawl-dedup-'));
  const diagnostics = createPerformanceDiagnostics({ dataDir: dir, observe: false });
  t.after(async () => {
    await diagnostics.close();
    await fs.rm(dir, { recursive: true, force: true });
  });

  const c = setupCrawl(t);
  const hold = Promise.withResolvers();
  const started = Promise.withResolvers();
  const wiring = createCrawlEngineWiring({
    db: c.db,
    crawlRepo: c.repository,
    crawlRounds: c.rounds,
    crawlScheduler: c.scheduler,
    crawlQueue: c.queue,
    clock: c.clock,
    accountsOf: id => [{ platform: 'Y', accountUid: String(id) }],
    accountRecordsOf: async () => {
      started.resolve();
      await hold.promise;
      return [];
    },
    perfDiagnostics: diagnostics,
  });

  wiring.rescanQueue.submit(1);
  await started.promise;
  // Trigger multiple overlapping wakeups while the first rescan is still in flight.
  wiring.rescanQueue.submit(2);
  wiring.rescanQueue.submit(3);
  const runs = [wiring.runTasks(), wiring.runTasks(), wiring.runTasks()];

  diagnostics.snapshot('during-overlapping-wakeups');
  hold.resolve();
  await Promise.all(runs);
  diagnostics.snapshot('after-wakeups-complete');
  await diagnostics.flush();

  const rows = await readRows(dir);
  const during = rows.find(row => row.event === 'stall.snapshot' && row.detail.reason === 'during-overlapping-wakeups');
  const after = rows.find(row => row.event === 'stall.snapshot' && row.detail.reason === 'after-wakeups-complete');
  assert.ok(during);
  assert.ok(after);
  const pumpCount = during.detail.activeTasks.filter(task => task.name === 'crawl.rescan_pump').length;
  const drainCount = during.detail.activeTasks.filter(task => task.name === 'crawl.run_tasks').length;
  assert.equal(pumpCount, 1, 'overlapping rescan submissions must keep at most one active crawl.rescan_pump');
  assert.ok(drainCount <= 1, 'overlapping runTasks calls must keep at most one active crawl.run_tasks');
  assert.equal(after.detail.activeTasks.length, 0, 'tracked crawl tasks must clear after completion');
});
