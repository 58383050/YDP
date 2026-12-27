import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createPortObserver } from '../../../src/server/crawl/port-observer.js';
import { WINDOW_MS } from '../../../src/server/crawl/port-observer-query.js';
import { setupCrawl } from '../../unit/crawl/_crawl-fixture.js';
import { createCoverCache } from '../../../src/server/cover/cache.js';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';
import { createCoverRoutes } from '../../../src/server/cover/routes.js';
import { createCrawlRoutes } from '../../../src/server/crawl/routes.js';
import { createPortTimeline } from '../../../src/server/crawl/port-timeline.js';
import { createPortRun } from '../../../src/server/crawl/port-run.js';
import { buildPortView } from '../../../src/server/crawl/port-observer-query.js';
import { createWaterfallRepository } from '../../../src/server/waterfall/repository.js';
import { createReleasedFacts } from '../../../src/server/waterfall/released-facts.js';
import { createPageIdentity } from '../../../src/server/waterfall/page-identity.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { createGates } from '../../../src/server/crawl/gates.js';
import { createLibraryRepository } from '../../../src/server/library/repository.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';

test('dashboard portsView keeps exact totals and 5-min window while bounding retained events', async (t) => {
  const { repository } = setupCrawl(t);
  let now = 1_700_000_000_000;
  const observer = createPortObserver({
    repository,
    pool: { exitSharedWithOtherAccount: () => false },
    clock: () => now,
    runStart: now,
    candidates: [7911],
  });
  const total = 1500;
  const stepMs = 1000;
  for (let i = 0; i < total; i += 1) {
    const rec = observer.taskRecorder({ kind: 'ajax', category: 'detail', source: 'P' });
    const token = rec.attempt(7911);
    now += stepMs;
    rec.done(token, { status: 200, headers: {} });
  }
  const view = observer.portsView({ now, eventPorts: new Set([7911]), eventLimit: 500 }).pixiv[0];
  assert.equal(view.run.ok, total, 'run totals must stay exact');
  assert.equal(view.window.ok, WINDOW_MS / stepMs, '5-min window counts must stay exact');
  assert.ok(view.events.length <= 500, `expected bounded events <= 500, got ${view.events.length}`);

  const route = createCrawlRoutes({ queue: { submit: () => ({}) }, isManaged: () => true, observer })
    .find((r) => r.path === '/api/dashboard/ports');
  const httpView = await route.handler({ req: { headers: { 'x-event-ports': '7911' } } });
  const httpPort = httpView.pixiv.find((p) => p.port === 7911);
  assert.ok(httpPort.events.length <= 500, `HTTP /api/dashboard/ports must bound events <= 500, got ${httpPort.events.length}`);
  assert.equal(httpPort.run.ok, total);

  // Full observer read without eventLimit retains > 500 events (E03 compliance).
  const fullView = observer.portsView({ now }).pixiv[0];
  assert.equal(fullView.events.length, total);
});

test('port-timeline prunes past cap even with an old pending row and deriveLast429 survives evicted chains', () => {
  const tl = createPortTimeline();
  tl.append({ id: 1, port: 7911, ts: 1000, kind: 'request', outcome: 'pending', detail: { kind: 'ajax', source: 'P' } });
  for (let i = 2; i <= 17000; i += 1) {
    tl.append({ id: i, port: 7911, ts: 1000 + i * 1000, kind: 'request', outcome: 'ok', detail: { kind: 'ajax', source: 'P' } });
  }
  const sel = tl.select(1000 + 17000 * 1000 - WINDOW_MS);
  assert.ok(sel.history().length <= 16385, `pending row at index 0 must not block pruning, got ${sel.history().length}`);
  // Late arrival after prune must not wipe historical run totals.
  tl.append({ id: 17001, port: 7911, ts: 1000 + 16990 * 1000, kind: 'request', outcome: 'ok', detail: { kind: 'ajax', source: 'P' } });
  assert.equal(tl.select(1000 + 17000 * 1000 - WINDOW_MS).summary(true).run.ok, 17000);

  // Evicting an older 429 chain from chainById must not throw in buildPortView/deriveLast429.
  const run = createPortRun(1);
  run.append(1, { port: 7911, ts: 10, kind: 'request', outcome: '429', detail: { kind: 'ajax', source: 'P', chainId: 'old-429' } });
  for (let i = 2; i <= 5000; i += 1) {
    run.append(i, { port: 7911, ts: 10 + i * 10, kind: 'request', outcome: 'ok', detail: { kind: 'ajax', source: 'P', chainId: `c-${i}` } });
  }
  const facts = run.select(7911, undefined, 100000);
  const view = buildPortView({ port: 7911, now: 100000, runStart: 1, hasActiveWork: true, ...facts });
  assert.equal(view.last429.recovered, true);
});

test('cached GET /api/cover/:workId skips full previewFacts and redundant pixel decodes', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-hotpath-'));
  const db = openDatabase(path.join(dir, 'r275.db'));
  t.after(() => {
    try { db.close(); } catch {}
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  migrate(db);

  assert.equal(Number(db.prepare('PRAGMA journal_size_limit').get().journal_size_limit), 67108864);

  const now = 1_700_000_000_000;
  const artistId = createIdentityRepository(db).createArtist({ status: 'confirmed' });
  const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(now).lastInsertRowid);
  db.prepare('INSERT INTO work_source (work_id, source, source_pid, status) VALUES (?, ?, ?, ?)').run(workId, 'Y', '100', 'available');
  db.prepare('INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, page_basis, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(workId, 'Y', '100', '400x300', null, null, now);
  const roundId = Number(db.prepare('INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES (?, ?, ?, ?)').run('b1', 'incremental', 'open', now).lastInsertRowid);
  db.prepare('INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(roundId, 'Y', workId, artistId, 'released', now);

  const gates = createGates({ repository: { listWorksByState: () => [], recordWork: () => {}, setWorkReleaseState: () => {} }, clock: () => now });
  const libraryRepo = createLibraryRepository(db);
  let listFilesCalls = 0;
  const countedLibraryRepo = {
    ...libraryRepo,
    listFiles(id) {
      listFilesCalls += 1;
      return libraryRepo.listFiles(id);
    },
  };
  const repo = createWaterfallRepository({
    db,
    released: createReleasedFacts({ db, gates }),
    libraryRepo: countedLibraryRepo,
    priority: createPriorityResolver(db),
    pageIdentity: createPageIdentity({ db }),
    artistOfAdmittedWork: () => artistId,
  });
  assert.equal(repo.previewFacts(workId, null, { admitted: true, checkOnly: true }), true);
  assert.equal(repo.previewFacts(workId, 'p0', { admitted: true, checkOnly: true }), false);
  assert.equal(listFilesCalls, 0, 'checkOnly previewFacts must not scan library files');

  const png = await sharp({ create: { width: 120, height: 90, channels: 3, background: { r: 30, g: 90, b: 140 } } }).png().toBuffer();
  const cache = createCoverCache({ dataDir: dir });
  cache.write({ workId, pageKey: null, artistId, contentType: 'image/png', bytes: png });

  let factsCalls = 0;
  const generator = createCoverGenerator({
    cache,
    factsOf: (id, pk) => {
      factsCalls += 1;
      return repo.previewFacts(id, pk, { admitted: true });
    },
    priority: { pick: () => 'Y' },
    clients: () => ({}),
    session: () => null,
    readBytes: () => png,
  });
  const routes = createCoverRoutes({
    generator,
    viewItemsOf: () => [],
    cache,
    publishedPage: repo.previewFacts,
  });
  const getCover = routes.find((r) => r.method === 'GET' && r.path === '/api/cover/:workId');
  const readOnce = async (ifNoneMatch = null) => {
    const written = { status: 0, headers: {}, body: null };
    await getCover.handler({
      req: { headers: ifNoneMatch ? { 'if-none-match': ifNoneMatch } : {} },
      params: { workId: String(workId) },
      query: new URLSearchParams(),
      res: {
        writeHead: (s, h) => { written.status = s; written.headers = h ?? {}; },
        end: (b) => { written.body = b ?? null; },
      },
    });
    return written;
  };
  const first = await readOnce();
  const second = await readOnce();
  assert.equal(first.status, 200);
  assert.equal(second.status, 200);
  assert.ok(first.headers.ETag, 'cached cover must emit ETag');
  assert.equal(first.headers['Cache-Control'], 'no-store');
  const third = await readOnce(first.headers.ETag);
  assert.equal(third.status, 304, 'matching If-None-Match must return 304 Not Modified');
  assert.equal(third.body, null);
  assert.equal(factsCalls, 0, 'cached hit must not invoke heavy previewFacts');
});

test('App.vue keeps WaterfallPage alive across dashboard route switches', () => {
  const appVue = fs.readFileSync(path.resolve('src/web/App.vue'), 'utf8');
  assert.match(appVue, /<keep-alive\b[^>]*>[\s\S]*?<WaterfallPage\b/, 'WaterfallPage must be wrapped in <keep-alive>');
});

test('background getCover calls respect concurrency cap instead of flooding site ports', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-bg-cap-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }));
  const png = await sharp({ create: { width: 40, height: 40, channels: 3, background: { r: 10, g: 20, b: 30 } } }).png().toBuffer();
  const cache = createCoverCache({ dataDir: dir });
  let current = 0;
  let peak = 0;
  const blockers = [];
  const generator = createCoverGenerator({
    cache,
    factsOf: (workId) => ({
      workId, artistId: 1, pageKey: null, relPath: null,
      versions: [{ source: 'Y', sourcePid: String(workId), status: 'ok' }],
    }),
    priority: { pick: () => 'Y' },
    clients: () => ({ fetchPosts: async ({ tags }) => ({ ok: true, works: [{ fileUrl: `http://127.0.0.1/${tags}.png` }] }) }),
    session: () => null,
    readBytes: () => { throw new Error('ENOENT'); },
    fetchRemote: async () => {
      current += 1;
      peak = Math.max(peak, current);
      const gate = Promise.withResolvers();
      blockers.push(gate);
      await gate.promise;
      current -= 1;
      return { ok: true, status: 200, errorKind: null, headers: { contentType: 'image/png' }, body: png };
    },
    concurrency: 2,
  });

  const pending = Promise.all(Array.from({ length: 8 }, (_, i) => generator.getCover({ workId: i + 1, tier: 'background' })));
  let done = false;
  pending.finally(() => { done = true; });
  for (let i = 0; i < 10; i += 1) await new Promise((r) => setImmediate(r));
  assert.ok(peak <= 2, `expected background getCover concurrency <= 2, got ${peak}`);
  while (!done) {
    for (const b of blockers.splice(0)) b.resolve();
    await new Promise((r) => setTimeout(r, 5));
  }
  const results = await pending;
  assert.ok(results.every((r) => r.ok));
});
