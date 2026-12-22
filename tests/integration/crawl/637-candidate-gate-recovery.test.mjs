import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createServer } from 'node:http';
import { setTimeout as delay } from 'node:timers/promises';
import sharp from 'sharp';
import { listenFree } from '../_listen.js';
import { setupCrawl, createTestEngine, yRecord } from '../../unit/crawl/_crawl-fixture.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { registerArtist, writeBinding } from '../../../src/server/identity/binding.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { createCoverWiring } from '../../../src/server/wiring/cover-domain.js';
import { createCoverConnection } from '../../../src/server/cover/similarity-provider.js';
import { createSimilarityDomain } from '../../../src/server/wiring/similarity.js';
import { createCrawlEngineWiring } from '../../../src/server/wiring/crawl-engine.js';

function makePng(background) {
  return sharp({ create: { width: 16, height: 16, channels: 3, background } }).png().toBuffer();
}

async function makeAnimatedWebp() {
  const a = await makePng('#369');
  const b = await makePng('#c60');
  return sharp([a, b], { join: { animated: true } }).webp().toBuffer();
}

function makeRecord(source, pid, extra = {}) {
  return {
    source,
    sourcePid: String(pid),
    contentKey: `ck-${source}-${pid}`,
    originUrl: `https://example.test/${source}/${pid}`,
    resolution: '1600x1200',
    postedAt: 1700000000000 + Number(pid),
    ...extra,
  };
}

async function setupConnectedEnv(t, {
  serveImage,
  accountRecordsOf,
  accountsOf,
  retryDelayMs = 15,
  isSelected = () => true,
}) {
  const crawl = setupCrawl(t, { isSelected });
  const origin = createServer((req, res) => serveImage(req, res));
  const port = await listenFree(origin);
  t.after(() => origin.close());
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-cand-gate-'));
  t.after(() => fs.rmSync(dataDir, { recursive: true, force: true }));

  const identityRepo = createIdentityRepository(crawl.db);
  const cover = createCoverConnection();
  const waterfallDomain = createWaterfallDomain({
    db: crawl.db,
    crawlRepo: crawl.repository,
    identityRepo,
    clock: crawl.clock,
    libraryRepo: { listFiles: () => [] },
    adapterRegistry: createAdapterRegistry(crawl.db),
  });
  const similarity = createSimilarityDomain({
    db: crawl.db,
    crawlRepo: crawl.repository,
    coverProvider: cover.provider,
    clock: crawl.clock,
    identityRepo,
    waterfallFoundation: waterfallDomain,
  });
  const wiring = createCrawlEngineWiring({
    db: crawl.db,
    crawlRepo: crawl.repository,
    crawlRounds: crawl.rounds,
    crawlScheduler: crawl.scheduler,
    crawlQueue: crawl.queue,
    clock: crawl.clock,
    accountRecordsOf,
    accountsOf,
    authorizationOf: async () => ({ accountUid: 'auth-1', detailAccountUids: null }),
    pixivCapacity: () => 1,
    siteCapacity: () => 1,
    isImportPending: () => false,
    coverProvider: cover.provider,
    similarity: similarity.drive.admit,
  });
  const coverWiring = createCoverWiring({
    dataDir,
    db: crawl.db,
    waterfallDomain,
    publishCover: wiring.onCoverReady,
    clients: (source) => ({
      fetchPosts: async ({ tags }) => ({
        ok: true,
        works: [{ fileUrl: `http://127.0.0.1:${port}/${source}/${tags}` }],
      }),
      fetchIllustPages: async (pid) => ({
        ok: true,
        pages: [{ coverUrl: `http://127.0.0.1:${port}/P/id:${pid}` }],
      }),
    }),
  });
  // Override retryDelayMs on generator for fast deterministic tests when requested.
  const { createCoverGenerator } = await import('../../../src/server/cover/generator.js');
  const { createPriorityResolver } = await import('../../../src/server/platform/priority.js');
  const fastGenerator = createCoverGenerator({
    listSelection: () => identityRepo.listSelection(),
    cache: coverWiring.cache,
    factsOf: (workId, pageKey) => waterfallDomain.repository.previewFacts(workId, pageKey, { admitted: true }),
    priority: createPriorityResolver(crawl.db),
    clients: (source) => ({
      fetchPosts: async ({ tags }) => ({
        ok: true,
        works: [{ fileUrl: `http://127.0.0.1:${port}/${source}/${tags}` }],
      }),
      fetchIllustPages: async (pid) => ({
        ok: true,
        pages: [{ coverUrl: `http://127.0.0.1:${port}/P/id:${pid}` }],
      }),
    }),
    session: () => ({ cookies: 'PHPSESSID=test', accountUid: 'auth-1' }),
    readBytes: async () => null,
    publish: wiring.onCoverReady,
    onBackgroundExhausted: wiring.onCoverReady,
    retryDelayMs,
    isImportPending: () => false,
  });
  cover.connect({ getCover: fastGenerator.getCover });
  return { crawl, identityRepo, waterfallDomain, similarity, wiring, generator: fastGenerator, port };
}

test('1. pagesPending Pixiv candidate must not poison similarity admission for healthy Y/D works of the same artist', async (t) => {
  const pngA = await makePng('#336699');
  const pngB = await makePng('#993366');
  const env = await setupConnectedEnv(t, {
    serveImage: (req, res) => {
      res.writeHead(200, { 'content-type': 'image/png' });
      res.end(req.url.includes('101') ? pngA : pngB);
    },
    accountsOf: () => [
      { id: 1, platform: 'P', accountUid: 'p1', status: 'active', first_full_done: 1 },
      { id: 2, platform: 'Y', accountUid: 'y1', status: 'active', first_full_done: 1 },
      { id: 3, platform: 'D', accountUid: 'd1', status: 'active', first_full_done: 1 },
    ],
    accountRecordsOf: async (platform) => {
      if (platform === 'P') {
        return [{ source: 'P', sourcePid: '9001', originUrl: 'https://www.pixiv.net/artworks/9001', pages: null, pagesPending: true }];
      }
      if (platform === 'Y') return [makeRecord('Y', 101)];
      return [makeRecord('D', 202)];
    },
  });

  const round = env.crawl.rounds.ensureStartupRound();
  const { task } = env.crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  await env.wiring.engine.executeTask(task);

  const released = env.crawl.gates.releaseSet(round.id);
  const pending = env.crawl.gates.pendingSet(round.id);
  assert.deepEqual(
    released.map((w) => w.source).sort(),
    ['D', 'Y'],
    'healthy Y and D works must pass similarity and enter release set despite a pagesPending P sibling',
  );
  assert.deepEqual(
    pending.map((w) => [w.source, w.release_state]),
    [['P', 'gate_pending']],
    'versionless pagesPending P work must stay in gate_pending',
  );
  const pWorkId = pending[0].work_id;
  assert.deepEqual(
    await env.similarity.drive.admit({ workId: pWorkId, crawlRoundId: round.id }),
    { ok: false },
    'versionless P work itself must still fail similarity admission (never fake single-page null success)',
  );
});

test('2. one permanently cover_unavailable (animated) peer must not block healthy peers from releasing', async (t) => {
  const anim = await makeAnimatedWebp();
  const pngA = await makePng('#228844');
  const pngB = await makePng('#884422');
  const env = await setupConnectedEnv(t, {
    serveImage: (req, res) => {
      if (req.url.includes('id:10')) {
        res.writeHead(200, { 'content-type': 'image/webp' });
        return res.end(anim);
      }
      res.writeHead(200, { 'content-type': 'image/png' });
      res.end(req.url.includes('id:11') ? pngA : pngB);
    },
    accountsOf: () => [{ id: 1, platform: 'Y', accountUid: 'y1', status: 'active', first_full_done: 1 }],
    accountRecordsOf: async () => [makeRecord('Y', 10), makeRecord('Y', 11), makeRecord('Y', 12)],
  });

  const round = env.crawl.rounds.ensureStartupRound();
  const { task } = env.crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  await env.wiring.engine.executeTask(task);

  const released = env.crawl.gates.releaseSet(round.id);
  const pending = env.crawl.gates.pendingSet(round.id);
  assert.equal(released.length, 2, 'both healthy static works must enter release set despite one animated peer');
  assert.equal(pending.length, 1, 'excluded animated work stays in gate_pending');
  assert.equal(
    env.crawl.db.prepare("SELECT COUNT(*) AS n FROM similarity_pair WHERE pair_state = 'completed'").get().n,
    1,
    'healthy peers must still compute real similarity pair between themselves',
  );
});

test('3. peer cover exhausting background retries wakes waiting healthy peers while foreground preview still retries', async (t) => {
  let brokenUpstream = true;
  let brokenHits = 0;
  const pngHealthy = await makePng('#4455aa');
  const pngRecovered = await makePng('#aa5544');
  const env = await setupConnectedEnv(t, {
    retryDelayMs: 15,
    serveImage: (req, res) => {
      if (req.url.includes('id:20')) {
        brokenHits += 1;
        if (brokenUpstream) return res.writeHead(500).end();
        res.writeHead(200, { 'content-type': 'image/png' });
        return res.end(pngRecovered);
      }
      res.writeHead(200, { 'content-type': 'image/png' });
      res.end(pngHealthy);
    },
    accountsOf: () => [{ id: 1, platform: 'Y', accountUid: 'y1', status: 'active', first_full_done: 1 }],
    accountRecordsOf: async () => [makeRecord('Y', 20), makeRecord('Y', 21)],
  });

  const round = env.crawl.rounds.ensureStartupRound();
  const { task } = env.crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  await env.wiring.engine.executeTask(task);

  for (let i = 0; i < 60 && env.crawl.gates.releaseSet(round.id).length === 0; i += 1) {
    await delay(25);
  }
  const released = env.crawl.gates.releaseSet(round.id);
  const pending = env.crawl.gates.pendingSet(round.id);
  assert.equal(released.length, 1, 'healthy work 21 must wake up and release once broken peer 20 exhausts background retries');
  assert.equal(pending.length, 1, 'broken work 20 itself must remain gate_pending');
  assert.ok(brokenHits <= 5, `background retries must be bounded without storm, got ${brokenHits}`);

  // Foreground preview request must still retry when upstream recovers.
  brokenUpstream = false;
  const brokenWorkId = pending[0].work_id;
  const fg = await env.generator.getCover({ workId: brokenWorkId, pageKey: null, tier: 'preview' });
  assert.equal(fg.ok, true, 'foreground preview click must still retry and succeed after upstream recovers');
});

test('4. multi-platform partial failure promotes exhausted sources (D/TWITTER/BILIBILI) without closing round or breaking full-rescan guard', async (t) => {
  const crawl = setupCrawl(t);
  const identity = createIdentityRepository(crawl.db);
  const artistId = registerArtist(identity, { selected: true });
  writeBinding(identity, { artistId, platform: 'D', accountUid: 'd1', displayName: 'a', origin: 'manual' });
  writeBinding(identity, { artistId, platform: 'TWITTER', accountUid: 'tw1', displayName: 'a', origin: 'manual' });
  writeBinding(identity, { artistId, platform: 'BILIBILI', accountUid: 'bi1', displayName: 'a', origin: 'manual' });
  writeBinding(identity, { artistId, platform: 'G', accountUid: 'g1', displayName: 'a', origin: 'manual' });

  const engine = createTestEngine(crawl, {
    accountsOf: identity.listAccounts,
    fetchRecords: async (platform) => {
      if (platform === 'G') throw Object.assign(new Error('posts_failed:http_429'), { outcome: 'http_429' });
      return [makeRecord(platform, platform === 'D' ? 301 : platform === 'TWITTER' ? 302 : 303)];
    },
  });

  const round = crawl.rounds.ensureStartupRound();
  const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId, scope: 'full_history' });
  await engine.executeTask(task);

  assert.equal(crawl.repository.getTask(task.id).status, 'failed_retryable', 'G failure still keeps task failed_retryable');
  assert.notEqual(crawl.repository.getRound(round.id).status, 'closed', 'unsettled task keeps round open');
  const releasedSources = crawl.gates.releaseSet(round.id, artistId).map((w) => w.source).sort();
  assert.deepEqual(
    releasedSources,
    ['BILIBILI', 'D', 'TWITTER'],
    'exhausted sources must move out of candidate and enter release set even when G fails with http_429',
  );
  const byPlatform = Object.fromEntries(identity.listAccounts(artistId).map((a) => [a.platform, a.first_full_done]));
  assert.deepEqual(
    byPlatform,
    { D: 1, TWITTER: 1, BILIBILI: 1, G: 0 },
    'completed accounts record first_full_done=1 while failing G stays 0',
  );

  // Negative guard: multi-account same source (TWITTER:tw1 ok, TWITTER:tw2 fails) must NOT partially promote TWITTER;
  // and full-rescan round must NOT promote partial sources before full artist completion.
  const artist2 = registerArtist(identity, { selected: true });
  writeBinding(identity, { artistId: artist2, platform: 'TWITTER', accountUid: 'tw1', displayName: 'b', origin: 'manual' });
  writeBinding(identity, { artistId: artist2, platform: 'TWITTER', accountUid: 'tw2', displayName: 'b', origin: 'manual' });
  const engine2 = createTestEngine(crawl, {
    accountsOf: identity.listAccounts,
    fetchRecords: async (_platform, uid) => {
      if (uid === 'tw2') throw Object.assign(new Error('posts_failed:timeout'), { outcome: 'timeout' });
      return [makeRecord('TWITTER', 401)];
    },
  });
  const t2 = crawl.scheduler.ensureTask({ roundId: round.id, artistId: artist2, scope: 'incremental' }).task;
  await engine2.executeTask(t2);
  assert.equal(crawl.gates.releaseSet(round.id, artist2).length, 0, 'source TWITTER with unfinished second UID must stay candidate');
  assert.equal(crawl.gates.pendingSet(round.id, artist2)[0].release_state, 'candidate');

  const rescanRound = crawl.rounds.openRescanRound();
  const artist3 = registerArtist(identity, { selected: true });
  writeBinding(identity, { artistId: artist3, platform: 'D', accountUid: 'd3', displayName: 'c', origin: 'manual' });
  writeBinding(identity, { artistId: artist3, platform: 'G', accountUid: 'g3', displayName: 'c', origin: 'manual' });
  const engine3 = createTestEngine(crawl, {
    accountsOf: identity.listAccounts,
    fetchRecords: async (platform) => {
      if (platform === 'G') throw Object.assign(new Error('posts_failed:http_429'), { outcome: 'http_429' });
      return [makeRecord('D', 501)];
    },
  });
  const t3 = crawl.scheduler.ensureTask({ roundId: rescanRound.id, artistId: artist3, scope: 'full_history' }).task;
  await engine3.executeTask(t3);
  assert.equal(crawl.gates.releaseSet(rescanRound.id, artist3).length, 0, 'full-rescan round must not partially publish');
});

test('5. runTasks recovers pre-existing stuck candidate/gate_pending rows (old failed receipt, orphaned pendingWorks, backfilled P) while keeping unsized 1038 works pending', async (t) => {
  const pngA = await makePng('#114477');
  const pngB = await makePng('#774411');
  const pngC = await makePng('#447711');
  const env = await setupConnectedEnv(t, {
    serveImage: (req, res) => {
      res.writeHead(200, { 'content-type': 'image/png' });
      if (req.url.includes('601')) return res.end(pngA);
      if (req.url.includes('602')) return res.end(pngB);
      res.end(pngC);
    },
    accountsOf: () => [
      { id: 1, platform: 'Y', accountUid: 'y1', status: 'active', first_full_done: 0 },
      { id: 2, platform: 'D', accountUid: 'd1', status: 'active', first_full_done: 0 },
      { id: 3, platform: 'P', accountUid: 'p1', status: 'active', first_full_done: 0 },
      { id: 4, platform: 'G', accountUid: 'g1', status: 'active', first_full_done: 0 },
    ],
    accountRecordsOf: async () => { throw new Error('must not re-fetch exhausted failed_retryable task'); },
  });

  const round = env.crawl.rounds.ensureStartupRound();
  env.crawl.repository.setRoundStatus(round.id, 'running');
  // Seed a retry-exhausted failed_retryable task (fail_count=5) where Y/D/P finished ok and only G failed 429.
  const task = env.crawl.repository.createTask({
    roundId: round.id, artistId: 1, tier: 1, scope: 'full_history', now: env.crawl.clock(),
  });
  env.crawl.repository.updateTask(task.id, {
    status: 'failed_retryable',
    failCount: 5,
    progressJson: JSON.stringify({
      account: 3,
      record: 0,
      facts: {
        'Y:y1': { total: 2, processed: 2, exhausted: true, outcome: 'ok', checkedAt: env.crawl.clock() },
        'D:d1': { total: 1, processed: 1, exhausted: true, outcome: 'ok', checkedAt: env.crawl.clock() },
        'P:p1': { total: 1, processed: 1, exhausted: true, outcome: 'ok', checkedAt: env.crawl.clock() },
        'G:g1': { exhausted: false, outcome: 'http_429', checkedAt: env.crawl.clock() },
      },
    }),
  });

  // Admit works A (Y), B (D), C (P with backfilled p0 version), D (Y with null resolution -> 1038 control).
  const wA = env.crawl.admission.admitSourceRecord(makeRecord('Y', 601), { now: env.crawl.clock() });
  const wB = env.crawl.admission.admitSourceRecord(makeRecord('D', 602), { now: env.crawl.clock() });
  const wC = env.crawl.admission.admitSourceRecord({
    source: 'P',
    sourcePid: '603',
    originUrl: 'https://www.pixiv.net/artworks/603',
    pages: [{ resolution: '1200x1600' }],
  }, { now: env.crawl.clock() });
  const wD = env.crawl.admission.admitSourceRecord(makeRecord('Y', 604, { resolution: null }), { now: env.crawl.clock() });

  const cwA = env.crawl.repository.recordWork({ roundId: round.id, source: 'Y', workId: wA.workId, artistId: 1, releaseState: 'gate_pending', now: env.crawl.clock() });
  const cwB = env.crawl.repository.recordWork({ roundId: round.id, source: 'D', workId: wB.workId, artistId: 1, releaseState: 'candidate', now: env.crawl.clock() });
  const cwC = env.crawl.repository.recordWork({ roundId: round.id, source: 'P', workId: wC.workId, artistId: 1, releaseState: 'gate_pending', now: env.crawl.clock() });
  const cwD = env.crawl.repository.recordWork({ roundId: round.id, source: 'Y', workId: wD.workId, artistId: 1, releaseState: 'gate_pending', now: env.crawl.clock() });

  // Stale failed receipts: A has pendingWorks=[], B has orphaned pendingWorks=[99999], C has NO pair event at all.
  env.crawl.repository.appendTaskEvent({
    taskId: task.id, ts: env.crawl.clock(), kind: 'pair',
    detail: { workId: wA.workId, source: 'Y', sourcePid: '601', resolution: '1600x1200', pageKey: null, coverOk: true, similarityOk: false, pendingWorks: [] },
  });
  env.crawl.repository.appendTaskEvent({
    taskId: task.id, ts: env.crawl.clock(), kind: 'pair',
    detail: { workId: wB.workId, source: 'D', sourcePid: '602', resolution: '1600x1200', pageKey: null, coverOk: true, similarityOk: false, pendingWorks: [99999] },
  });

  await env.wiring.engine.runTasks();

  const releasedIds = env.crawl.gates.releaseSet(round.id, 1).map((w) => w.id).sort((a, b) => a - b);
  assert.deepEqual(
    releasedIds,
    [cwA.id, cwB.id, cwC.id],
    'all three stuck works (old failed receipt, orphaned candidate, backfilled P without pair event) must recover and release',
  );
  assert.equal(env.crawl.repository.getWork(cwD.id).release_state, 'gate_pending', 'unsized work D (1038) must remain gate_pending');
});
