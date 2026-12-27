// 历史存量数据一次性去重回补（Phase 3 历史 similarity_pair 强同图补算、调度优先级、断点续跑与 O(1) 跳过）
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createContentKeyBackfill } from '../../../src/server/platform/works/content-key-backfill.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createLibraryRepository } from '../../../src/server/library/repository.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createStrongDedupReconciler } from '../../../src/server/similarity/dedup-reconciler.js';
import { createSimilarityDomain } from '../../../src/server/wiring/similarity.js';
import { createHistoricalDedupBackfill } from '../../../src/server/similarity/dedup-backfill.js';

function makeEnv(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-dedup-str-'));
  const libRoot = path.join(dir, 'lib');
  fs.mkdirSync(libRoot, { recursive: true });
  const db = openDatabase(path.join(dir, 't.db'));
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  const identityRepo = createIdentityRepository(db);
  const libraryRepo = createLibraryRepository(db);
  libraryRepo.ensureConfig(libRoot, path.join(dir, 'backup'));
  const crawlRepo = createCrawlRepository(db);
  const adapterRegistry = createAdapterRegistry(db);
  const simStores = createSimilarityStores(db, { clock: () => 2000 });
  const waterfall = createWaterfallDomain({
    db, identityRepo, crawlRepo, libraryRepo, adapterRegistry,
    similarityRead: () => simStores.ports.read,
    clock: () => 2000,
  });
  return { dir, libRoot, db, identityRepo, libraryRepo, crawlRepo, simStores, waterfall };
}

function releaseWork(crawlRepo, roundId, source, workId, artistId, now = 10) {
  const row = crawlRepo.recordWork({ roundId, source, workId, artistId, releaseState: 'candidate', now });
  crawlRepo.setWorkReleaseState(row.id, 'released');
}

function insertLegacyWork(db, { source, sourcePid, contentKey = null, resolution = '320x400', pageKey = null, pageBasis = null, now = 1 }) {
  const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(now).lastInsertRowid);
  db.prepare("INSERT INTO work_source (work_id, source, source_pid, status) VALUES (?, ?, ?, 'available')").run(workId, source, sourcePid);
  db.prepare(
    `INSERT INTO work_version (work_id, source, source_pid, resolution, content_key, page_key, page_basis, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(workId, source, sourcePid, resolution, contentKey, pageKey, pageBasis, now);
  return { workId };
}

async function makeIllustration(seed = 1) {
  const bg = seed === 1 ? '#e8f0ff' : '#fff0e6';
  const hair = seed === 1 ? '#3a4a8a' : '#8a3a5a';
  const dress = seed === 1 ? '#2255aa' : '#aa4422';
  const svg = `<svg width="320" height="400" xmlns="http://www.w3.org/2000/svg">
    <rect width="320" height="400" fill="${bg}"/>
    <circle cx="160" cy="135" r="72" fill="#ffe2cc" stroke="#2a1d1d" stroke-width="4"/>
    <path d="M88 130 Q160 35 232 130 L240 210 L80 210 Z" fill="${hair}" stroke="#1a1a2e" stroke-width="4"/>
    <circle cx="160" cy="145" r="56" fill="#ffe2cc"/>
    <ellipse cx="136" cy="140" rx="10" ry="12" fill="#223366"/>
    <ellipse cx="184" cy="140" rx="10" ry="12" fill="#223366"/>
    <circle cx="133" cy="136" r="3" fill="#ffffff"/>
    <circle cx="181" cy="136" r="3" fill="#ffffff"/>
    <path d="M148 168 Q160 176 172 168" fill="none" stroke="#993344" stroke-width="3"/>
    <polygon points="95,215 225,215 255,390 65,390" fill="${dress}" stroke="#111122" stroke-width="4"/>
    <rect x="20" y="20" width="60" height="60" rx="8" fill="#88ccee" stroke="#225577" stroke-width="3"/>
  </svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

async function makeExpressionEdit(baseBytes) {
  const svg = Buffer.from(`<svg width="320" height="400">
    <rect x="120" y="124" width="80" height="32" fill="#ffe2cc"/>
    <path d="M124 140 Q136 130 148 140" fill="none" stroke="#1a1218" stroke-width="5"/>
    <path d="M172 140 Q184 130 196 140" fill="none" stroke="#1a1218" stroke-width="5"/>
    <ellipse cx="160" cy="172" rx="14" ry="12" fill="#d94e67" stroke="#220000" stroke-width="3"/>
  </svg>`);
  return sharp(baseBytes).composite([{ input: svg }]).png().toBuffer();
}

test('hist-backfill-3 历史已完成 similarity_pair 强同图补算：勾选画师优先、同平台零解码、断点续跑与 O(1) 跳过', async (t) => {
  const { db, identityRepo, crawlRepo, simStores, waterfall } = makeEnv(t);
  const artist1 = identityRepo.createArtist({ status: 'confirmed' });
  const artist2 = identityRepo.createArtist({ status: 'confirmed' });
  identityRepo.setSelection(artist2, true);
  const round = crawlRepo.createRound({ batchId: 'hist-sim', kind: 'incremental', startedAt: 1 });

  const base1 = await makeIllustration(1);
  const base1Jpg = await sharp(base1).jpeg({ quality: 72 }).toBuffer();
  const base1Expr = await makeExpressionEdit(base1);
  const base2 = await makeIllustration(2);
  const base2Webp = await sharp(base2).webp({ quality: 72 }).toBuffer();

  const a1Y = insertLegacyWork(db, { source: 'Y', sourcePid: 'a1y', contentKey: 'md5_a1y' });
  const a1G = insertLegacyWork(db, { source: 'G', sourcePid: 'a1g', contentKey: 'md5_a1g' });
  const a2P = insertLegacyWork(db, { source: 'P', sourcePid: 'a2p', pageKey: 'p0', pageBasis: 'pages_response' });
  const a2Tw1 = insertLegacyWork(db, { source: 'TWITTER', sourcePid: 'a2tw1!1', contentKey: 'md5_tw1' });
  const a2Tw2 = insertLegacyWork(db, { source: 'TWITTER', sourcePid: 'a2tw2!1', contentKey: 'md5_tw2' });
  const a2Bsky = insertLegacyWork(db, { source: 'BLUESKY', sourcePid: 'u~1!1', contentKey: 'md5_bsky' });

  for (const [artistId, source, workId] of [
    [artist1, 'Y', a1Y.workId], [artist1, 'G', a1G.workId],
    [artist2, 'P', a2P.workId], [artist2, 'TWITTER', a2Tw1.workId],
    [artist2, 'TWITTER', a2Tw2.workId], [artist2, 'BLUESKY', a2Bsky.workId],
  ]) {
    releaseWork(crawlRepo, round.id, source, workId, artistId);
  }

  simStores.pairs.savePairFacts([
    { artistId: artist1, roundId: null, workId: a1Y.workId, pageKey: null, peerWorkId: a1G.workId, peerPageKey: null, pairResult: 'match', pairState: 'completed', pairOrigin: 'new' },
    { artistId: artist2, roundId: null, workId: a2Tw1.workId, pageKey: null, peerWorkId: a2Tw2.workId, peerPageKey: null, pairResult: 'match', pairState: 'completed', pairOrigin: 'new' },
    { artistId: artist2, roundId: null, workId: a2P.workId, pageKey: 'p0', peerWorkId: a2Tw1.workId, peerPageKey: null, pairResult: 'match', pairState: 'completed', pairOrigin: 'new' },
    { artistId: artist2, roundId: null, workId: a2P.workId, pageKey: 'p0', peerWorkId: a2Bsky.workId, peerPageKey: null, pairResult: 'match', pairState: 'completed', pairOrigin: 'new' },
  ]);

  const coverByKey = new Map([
    [`${a1Y.workId}#`, base2], [`${a1G.workId}#`, base2Webp],
    [`${a2P.workId}#p0`, base1], [`${a2Tw1.workId}#`, base1Jpg],
    [`${a2Tw2.workId}#`, base1Jpg], [`${a2Bsky.workId}#`, base1Expr],
  ]);

  const fetchedPairs = [];
  const abort1 = new AbortController();
  let paused = true;

  const factsOf = async (pair) => {
    fetchedPairs.push(`${pair.workId}:${pair.peerWorkId}`);
    if (fetchedPairs.length === 1) abort1.abort();
    return [
      { coverState: 'available', cover: coverByKey.get(`${pair.workId}#${pair.pageKey ?? ''}`) },
      { coverState: 'available', cover: coverByKey.get(`${pair.peerWorkId}#${pair.peerPageKey ?? ''}`) },
    ];
  };

  const reconciler = createStrongDedupReconciler({ db, dedupStore: simStores.dedup, factsOf });
  const backfill = createHistoricalDedupBackfill({
    db, dedupStore: simStores.dedup, reconciler,
    contentKeyBackfill: createContentKeyBackfill(db, { clock: () => 2000, dedupStore: simStores.dedup }),
    listSelection: () => identityRepo.listSelection(),
    factsOf,
    isPaused: () => paused,
    clock: () => 2000,
    yieldMs: 0,
  });

  // 1. paused 让位
  const pausedRes = await backfill.run();
  assert.equal(pausedRes.paused, true);
  assert.equal(pausedRes.done, false);
  assert.equal(fetchedPairs.length, 0);

  // 2. 中途打断：勾选画师 artist2 优先，同平台零解码
  paused = false;
  const partRes = await backfill.run({ signal: abort1.signal });
  assert.equal(partRes.done, false);
  assert.equal(fetchedPairs.length, 1);
  assert.ok(fetchedPairs[0].includes(String(a2P.workId)));

  // 3. 断点续跑不重算已落账对，完成后标 done
  const fullRes = await backfill.run();
  assert.equal(fullRes.done, true);
  assert.equal(fetchedPairs.length, 3);
  assert.equal(
    fetchedPairs.some((entry) => entry === `${a2Tw1.workId}:${a2Tw2.workId}` || entry === `${a2Tw2.workId}:${a2Tw1.workId}`),
    false,
  );

  assert.equal(simStores.dedup.getDecision({ workId: a2P.workId, pageKey: 'p0', peerWorkId: a2Tw1.workId, peerPageKey: null })?.decision, 'strong_dup');
  assert.equal(simStores.dedup.getDecision({ workId: a2P.workId, pageKey: 'p0', peerWorkId: a2Bsky.workId, peerPageKey: null })?.decision, 'not_dup');
  assert.equal(simStores.dedup.getDecision({ workId: a2Tw1.workId, pageKey: null, peerWorkId: a2Tw2.workId, peerPageKey: null }), null);
  assert.equal(simStores.dedup.getDecision({ workId: a1Y.workId, pageKey: null, peerWorkId: a1G.workId, peerPageKey: null })?.decision, 'strong_dup');

  const a2Cards = waterfall.view.buildView().items;
  assert.equal(a2Cards.length, 3);
  assert.deepEqual(a2Cards.find((c) => c.workId === a2P.workId).sources.map((s) => s.source).sort(), ['P', 'TWITTER']);

  // 4. 完成后 O(1) 跳过 + wiring 接线验证
  const beforeCount = fetchedPairs.length;
  const third = await backfill.run();
  assert.equal(third.skipped, true);
  assert.equal(third.done, true);
  assert.equal(fetchedPairs.length, beforeCount);

  const simDomain = createSimilarityDomain({
    db, crawlRepo,
    waterfallFoundation: { repository: waterfall.repository, orderProjection: waterfall.orderProjection },
    identityRepo,
    coverProvider: { coverOf: async () => ({ coverState: 'pending' }), factsOf },
    publish: () => {},
    clock: () => 2000,
    isImportPending: () => false,
  });
  const wiredRes = await simDomain.drive.runDedupBackfill();
  assert.equal(wiredRes.skipped, true);
});

test('hist-backfill-4 封面暂 pending 不误标完成、勾选画师同轮不重复取图且下次启动幂等补齐', async (t) => {
  const { db, identityRepo, crawlRepo, simStores } = makeEnv(t);
  const artist1 = identityRepo.createArtist({ status: 'confirmed' });
  identityRepo.setSelection(artist1, true);
  const round = crawlRepo.createRound({ batchId: 'hist-pend', kind: 'incremental', startedAt: 1 });

  const tw = insertLegacyWork(db, { source: 'TWITTER', sourcePid: '7001!1', contentKey: 'md5_tw' });
  const bsky = insertLegacyWork(db, { source: 'BLUESKY', sourcePid: 'e~1!1', contentKey: 'md5_bsky' });
  releaseWork(crawlRepo, round.id, 'TWITTER', tw.workId, artist1);
  releaseWork(crawlRepo, round.id, 'BLUESKY', bsky.workId, artist1);
  simStores.pairs.savePairFacts([
    { artistId: artist1, roundId: null, workId: tw.workId, pageKey: null, peerWorkId: bsky.workId, peerPageKey: null, pairResult: 'match', pairState: 'completed', pairOrigin: 'new' },
  ]);

  const img = await makeIllustration(1);
  const imgJpg = await sharp(img).jpeg({ quality: 75 }).toBuffer();
  let coverReady = false;
  let fetchCalls = 0;
  const factsOf = async () => {
    fetchCalls += 1;
    return coverReady
      ? [{ coverState: 'available', cover: img }, { coverState: 'available', cover: imgJpg }]
      : [{ coverState: 'pending' }, { coverState: 'pending' }];
  };

  const reconciler = createStrongDedupReconciler({ db, dedupStore: simStores.dedup, factsOf });
  const backfill = createHistoricalDedupBackfill({
    db, dedupStore: simStores.dedup, reconciler,
    contentKeyBackfill: createContentKeyBackfill(db, { clock: () => 2000, dedupStore: simStores.dedup }),
    listSelection: () => identityRepo.listSelection(),
    factsOf,
    clock: () => 2000,
    yieldMs: 0,
  });

  // 首次运行：封面 pending → 不误标 done，且勾选画师不会在同一轮被全局扫描重复调用 factsOf
  const first = await backfill.run();
  assert.equal(first.done, false);
  assert.equal(fetchCalls, 1, 'selected artist must NOT be scanned twice in the same run');

  // 第二次运行（模拟重启后封面就绪）：补算通过并置 done
  coverReady = true;
  const second = await backfill.run();
  assert.equal(second.done, true);
  assert.equal(simStores.dedup.getDecision({ workId: tw.workId, pageKey: null, peerWorkId: bsky.workId, peerPageKey: null })?.decision, 'strong_dup');
});
