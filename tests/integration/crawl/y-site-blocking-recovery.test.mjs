import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as turn } from 'node:timers/promises';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createSitePorts } from '../../../src/server/platform/site-ports.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createRescanRunner } from '../../../src/server/crawl/rescan-runner.js';
import { createEngine } from '../../../src/server/crawl/engine.js';
import { createGates } from '../../../src/server/crawl/gates.js';
import { createTaskDrain } from '../../../src/server/crawl/task-drain.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createGalleryCatalog } from '../../../src/server/platform/gallery-catalog.js';
import { httpGet } from '../../../src/server/platform/http-get.js';
import http from 'node:http';
import { listenFree } from '../_listen.js';
import { setupCrawl } from '../../unit/crawl/_crawl-fixture.js';

test('sitePorts.run removes aborted pending jobs from queue and does not run stale requests after cooldown', async (t) => {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());

  const ports = createSitePorts({
    db,
    pool: createPortPool(),
    wake() {},
    launch: async ({ ready }) => ready('8.8.8.8'),
  });
  await ports.run('Y', () => ({ outcome: 'http_429', status: 429, retryAfter: '60' }), { category: 'catalog' });

  const stop = new AbortController();
  let executed = false;
  const pending = ports.run('Y', () => {
    executed = true;
    return { ok: true };
  }, { category: 'catalog', signal: stop.signal });

  assert.equal(ports.queued('Y', 8377), 1);
  stop.abort();
  await assert.rejects(pending, (err) => err?.name === 'AbortError' || err?.code === 'ABORT_ERR');
  assert.equal(ports.queued('Y', 8377), 0, 'aborted waiter must be removed from Y pending queue');
  assert.equal(executed, false);
});

test('rescan-runner bounds post-catalog running tasks when onCatalogFetched frees Y slot early and aborts stale tasks on reclaim', async (t) => {
  let now = 1_700_000_000_000;
  const c = setupCrawl(t, { clock: () => now });
  const gates = createGates({ repository: c.repository, clock: () => now });
  const postCatalogHeld = [];
  const signals = [];
  let releaseAll = false;
  let maxConcurrent = 0;
  let currentConcurrent = 0;

  const engine = createEngine({
    repository: c.repository,
    rounds: c.rounds,
    scheduler: c.scheduler,
    gates,
    admission: { admitSourceRecord: () => ({ workId: 1, result: 'independent' }) },
    fetchRecords: async (_platform, _uid, _auth, options = {}) => {
      signals.push(options.signal);
      currentConcurrent += 1;
      maxConcurrent = Math.max(maxConcurrent, currentConcurrent);
      try {
        options.onCatalogFetched?.();
        if (!releaseAll) {
          const blocker = Promise.withResolvers();
          postCatalogHeld.push(blocker);
          await blocker.promise;
        }
        return [];
      } finally {
        currentConcurrent -= 1;
      }
    },
    authorization: () => null,
    pixivCapacity: () => 0,
    siteCapacity: (site) => (site === 'Y' ? 1 : 0),
    accountsOf: (id) => [{ platform: 'Y', accountUid: `y-${id}`, first_full_done: 1 }],
    pairs: { cover: async () => ({ ok: true }), similarity: async () => ({ ok: true }) },
    clock: () => now,
  });

  const drain = createTaskDrain({
    waitingForPort: new Set(),
    pixivCapacity: () => 0,
    siteCapacity: (site) => (site === 'Y' ? 1 : 0),
    clock: () => now,
    repository: c.repository,
    scheduler: c.scheduler,
    accountsOf: (id) => [{ platform: 'Y', accountUid: `y-${id}`, first_full_done: 1 }],
    executeTask: engine.executeTask,
    isImportPending: () => false,
    publishing: { promoteSettledArtists() {}, settle() {} },
  });

  const runner = createRescanRunner({
    repository: c.repository,
    rounds: c.rounds,
    scheduler: c.scheduler,
    accountsOf: (id) => [{ platform: 'Y', accountUid: `y-${id}`, first_full_done: 1 }],
    executeTask: engine.executeTask,
    isImportPending: () => false,
    clock: () => now,
    pixivCapacity: () => 0,
    siteCapacity: (site) => (site === 'Y' ? 1 : 0),
    slots: drain.slots,
    reapStaleRunning: () => {
      const reclaimed = c.scheduler.reclaimStaleRunning(1000);
      if (reclaimed.tasks.length || reclaimed.rescans.length) runner.onReclaimed(reclaimed);
      return reclaimed;
    },
    runningTimeoutMs: 1000,
  });

  for (let artistId = 1; artistId <= 20; artistId += 1) {
    c.queue.submit(artistId);
  }
  const sweep = runner.enqueueRescan();
  for (let i = 0; i < 40; i += 1) await turn();

  assert.ok(maxConcurrent <= 12, `post-catalog active rescans must stay bounded (got ${maxConcurrent})`);
  assert.ok(signals.every((sig) => sig instanceof AbortSignal), 'fetchRecords must receive an AbortSignal');

  // Advance clock past runningTimeoutMs and verify reclaim aborts the hung signal.
  now += 2000;
  const reclaimed = c.scheduler.reclaimStaleRunning(1000);
  runner.onReclaimed(reclaimed);
  assert.ok(signals.some((sig) => sig?.aborted === true), 'reclaimed stale rescan must abort in-flight signal');

  releaseAll = true;
  for (const b of postCatalogHeld) b.resolve();
  await sweep;
});

test('Y post-catalog cap does not block P rescans from starting', async (t) => {
  let now = 1_700_000_000_000;
  const c = setupCrawl(t, { clock: () => now });
  const gates = createGates({ repository: c.repository, clock: () => now });
  const yBlockers = [];
  let releaseY = false;
  let pStarted = 0;

  const engine = createEngine({
    repository: c.repository,
    rounds: c.rounds,
    scheduler: c.scheduler,
    gates,
    admission: { admitSourceRecord: () => ({ workId: 1, result: 'independent' }) },
    fetchRecords: async (platform, _uid, _auth, options = {}) => {
      if (platform === 'P') {
        pStarted += 1;
        return [];
      }
      options.onCatalogFetched?.();
      if (!releaseY) {
        const gate = Promise.withResolvers();
        yBlockers.push(gate);
        await gate.promise;
      }
      return [];
    },
    authorization: () => ({ accountUid: 'p-auth' }),
    pixivCapacity: () => 2,
    siteCapacity: (site) => (site === 'Y' ? 1 : 0),
    accountsOf: (id) => (id <= 10
      ? [{ platform: 'Y', accountUid: `y-${id}`, first_full_done: 1 }]
      : [{ platform: 'P', accountUid: `p-${id}`, first_full_done: 1 }]),
    pairs: { cover: async () => ({ ok: true }), similarity: async () => ({ ok: true }) },
    clock: () => now,
  });

  const drain = createTaskDrain({
    waitingForPort: new Set(),
    pixivCapacity: () => 2,
    siteCapacity: (site) => (site === 'Y' ? 1 : 0),
    clock: () => now,
    repository: c.repository,
    scheduler: c.scheduler,
    accountsOf: (id) => (id <= 10
      ? [{ platform: 'Y', accountUid: `y-${id}`, first_full_done: 1 }]
      : [{ platform: 'P', accountUid: `p-${id}`, first_full_done: 1 }]),
    executeTask: engine.executeTask,
    isImportPending: () => false,
    publishing: { promoteSettledArtists() {}, settle() {} },
  });

  const runner = createRescanRunner({
    repository: c.repository,
    rounds: c.rounds,
    scheduler: c.scheduler,
    accountsOf: (id) => (id <= 10
      ? [{ platform: 'Y', accountUid: `y-${id}`, first_full_done: 1 }]
      : [{ platform: 'P', accountUid: `p-${id}`, first_full_done: 1 }]),
    executeTask: engine.executeTask,
    isImportPending: () => false,
    clock: () => now,
    pixivCapacity: () => 2,
    siteCapacity: (site) => (site === 'Y' ? 1 : 0),
    slots: drain.slots,
  });

  for (let id = 1; id <= 12; id += 1) c.queue.submit(id);
  const sweep = runner.enqueueRescan();
  for (let i = 0; i < 60; i += 1) await turn();

  assert.equal(yBlockers.length, 8, 'Y post-catalog should stay capped at 8');
  assert.equal(pStarted, 2, 'P rescans must not be blocked by Y post-catalog saturation');
  releaseY = true;
  for (const b of yBlockers) b.resolve();
  await sweep;
});

test('Y->D supplement aborts promptly when signal aborts while queued in D sitePorts', async (t) => {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());
  const sitePorts = createSitePorts({
    db,
    pool: createPortPool(),
    credentials: () => ({ cookies: 'd=1' }),
    wake() {},
    launch: async ({ ready }) => ready('8.8.8.8'),
  });
  await sitePorts.run('D', () => ({ outcome: 'http_429', status: 429, retryAfter: '60' }), { category: 'catalog' });
  const fetcher = createRecordFetcher({
    sitePorts,
    clients: (source) => ({
      fetchPosts: async () => (source === 'Y'
        ? { ok: true, works: [{ sourcePid: '1', originUrl: 'https://www.pixiv.net/artworks/12345' }] }
        : { ok: true, works: [] }),
    }),
  });
  const ac = new AbortController();
  let catalogFetched = false;
  const run = fetcher.fetchAccountRecords('Y', 'artist', undefined, {
    signal: ac.signal,
    onCatalogFetched: () => {
      catalogFetched = true;
      setTimeout(() => ac.abort(), 30);
    },
  });
  const records = await Promise.race([
    run,
    new Promise((_, rej) => setTimeout(() => rej(new Error('supplement_hung')), 1000)),
  ]);
  assert.equal(catalogFetched, true);
  assert.equal(records.length, 1);
  assert.equal(sitePorts.queued('D', 7907), 0, 'aborted supplement lookup must leave D queue');
});

test('gallery-catalog coalesced callers abort independently without killing live peers', async () => {
  const gate = Promise.withResolvers();
  let extractAborted = false;
  async function* extract(_query, route) {
    route.signal?.addEventListener('abort', () => { extractAborted = true; }, { once: true });
    await gate.promise;
    yield { id: 42, file_url: 'https://files.yande.re/image/42.jpg' };
  }
  const catalog = createGalleryCatalog(extract, 'Y', 'https://yande.re');
  const ac1 = new AbortController();
  const ac2 = new AbortController();
  const p1 = catalog('artist_tag', { kind: 'port', port: 8377, signal: ac1.signal });
  const p2 = catalog('artist_tag', { kind: 'port', port: 8377, signal: ac2.signal });
  ac1.abort();
  const r1 = await Promise.race([
    p1,
    new Promise((_, rej) => setTimeout(() => rej(new Error('caller1_hung')), 500)),
  ]);
  assert.equal(r1.ok, false);
  assert.equal(extractAborted, false, 'aborting one coalesced caller must not abort live peer');
  gate.resolve();
  const r2 = await p2;
  assert.equal(r2.ok, true);
  assert.equal(r2.body.length, 1);
});

test('httpGet honors egress.signal abort', async (t) => {
  const server = http.createServer((_req, _res) => {
    // Intentionally hold open until aborted.
  });
  const port = await listenFree(server);
  t.after(() => {
    server.closeAllConnections?.();
    server.close();
  });
  const ac = new AbortController();
  const started = Date.now();
  setTimeout(() => ac.abort(), 40);
  const res = await httpGet(`http://127.0.0.1:${port}/slow`, {
    timeoutMs: 5000,
    egress: { kind: 'direct', signal: ac.signal },
  });
  const elapsed = Date.now() - started;
  assert.equal(res.ok, false);
  assert.equal(res.errorKind, 'timeout');
  assert.ok(elapsed < 1000, `expected egress.signal abort within 1000ms, got ${elapsed}ms`);
});
