// 先红后绿（第 3 步：打通 similarity/ 到「图片大集合」去重 + 强同图复核 + 同平台严格负例）：
// 1. 强同图复核（strong.node Rust N-API 核）：区分跨站重压/缩放/微移 vs 表情/腮红/文字差分/裁剪/镜像，
//    且实测 Rust 核相对纯 JS 提升 >= 30%；
// 2. 严格同平台边界负例：同平台（TWITTER vs TWITTER、P p0 vs P p1）非 MD5 绝不自动合并、隐藏或跳过下载，
//    含传递性负例（P p0 <-> TWITTER <-> P p1 不得传递合并两个 P 页）；
// 3. 跨平台强同图自动合并（一手↔一手、一手↔二手、二手↔二手、多图作品逐页对齐 y1-p1-d1 / y2-p2-d2）：
//    瀑布流只展示最优主图并保留全部来源记录，下载层感知集合避免重复下载；
// 4. manual_separated 阻止自动合并，manual_merged 允许人工确认合并。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAdmission } from '../../../src/server/platform/works/admission.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createLibraryRepository } from '../../../src/server/library/repository.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createDownloadDomain } from '../../../src/server/download/domain.js';
import { verifyStrongDuplicate, strongMetricsJsReference } from '../../../src/server/similarity/strong-duplicate.js';
import { createStrongDedupReconciler } from '../../../src/server/similarity/dedup-reconciler.js';

async function makeIllustration(seed = 1) {
  const w = 320, h = 400;
  const bg = seed === 1 ? '#e8f0ff' : '#fff0e6';
  const hair = seed === 1 ? '#3a4a8a' : '#8a3a5a';
  const dress = seed === 1 ? '#2255aa' : '#aa4422';
  const svg = `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
    <rect width="${w}" height="${h}" fill="${bg}"/>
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

async function addLocalEdit(baseBytes, kind) {
  const w = 320, h = 400;
  if (kind === 'expression') {
    const svg = Buffer.from(`<svg width="${w}" height="${h}">
      <rect x="120" y="124" width="80" height="32" fill="#ffe2cc"/>
      <path d="M124 140 Q136 130 148 140" fill="none" stroke="#1a1218" stroke-width="5"/>
      <path d="M172 140 Q184 130 196 140" fill="none" stroke="#1a1218" stroke-width="5"/>
      <ellipse cx="160" cy="172" rx="14" ry="12" fill="#d94e67" stroke="#220000" stroke-width="3"/>
    </svg>`);
    return sharp(baseBytes).composite([{ input: svg }]).png().toBuffer();
  }
  if (kind === 'text') {
    const svg = Buffer.from(`<svg width="${w}" height="${h}">
      <rect x="205" y="25" width="96" height="52" rx="10" fill="#ffffff" stroke="#111111" stroke-width="3"/>
      <line x1="218" y1="42" x2="288" y2="42" stroke="#111111" stroke-width="4"/>
      <line x1="218" y1="60" x2="275" y2="60" stroke="#111111" stroke-width="4"/>
    </svg>`);
    return sharp(baseBytes).composite([{ input: svg }]).png().toBuffer();
  }
  if (kind === 'crop') {
    return sharp(baseBytes).extract({ left: 26, top: 0, width: w - 26, height: h }).png().toBuffer();
  }
  return baseBytes;
}

function makeEnv(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-strong-'));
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
  const simStores = createSimilarityStores(db, { clock: () => 1000 });
  const waterfall = createWaterfallDomain({
    db, identityRepo, crawlRepo, libraryRepo, adapterRegistry,
    similarityRead: () => simStores.ports.read,
    clock: () => 1000,
  });
  return { dir, libRoot, db, identityRepo, libraryRepo, crawlRepo, simStores, waterfall };
}

test('dedup-step3 强同图复核区分跨站重压/缩放 vs 表情/文字/裁剪差分，且 Rust 核提速 >= 30%', async () => {
  const base = await makeIllustration(1);
  const jpeg70 = await sharp(base).jpeg({ quality: 70 }).toBuffer();
  const downWebp = await sharp(base).resize(160, 200, { kernel: 'mitchell' }).webp({ quality: 72 }).toBuffer();
  const expr = await addLocalEdit(base, 'expression');
  const text = await addLocalEdit(base, 'text');
  const crop = await addLocalEdit(base, 'crop');

  const rJpeg = await verifyStrongDuplicate(base, jpeg70);
  const rDown = await verifyStrongDuplicate(base, downWebp);
  const rExpr = await verifyStrongDuplicate(base, expr);
  const rText = await verifyStrongDuplicate(base, text);
  const rCrop = await verifyStrongDuplicate(base, crop);

  assert.equal(rJpeg.strong, true, `JPEG q70 must be strong duplicate: ${JSON.stringify(rJpeg)}`);
  assert.equal(rDown.strong, true, `50% downscale WebP must be strong duplicate: ${JSON.stringify(rDown)}`);
  assert.equal(rExpr.strong, false, `expression variant must NOT be strong duplicate: ${JSON.stringify(rExpr)}`);
  assert.equal(rText.strong, false, `text bubble variant must NOT be strong duplicate: ${JSON.stringify(rText)}`);
  assert.equal(rCrop.strong, false, `cropped variant must NOT be strong duplicate: ${JSON.stringify(rCrop)}`);

  // 性能基准：同一 128x128 RGB 缓冲下，Rust 核相对纯 JS 提速 >= 30%
  const rgbA = await sharp(base).removeAlpha().resize(128, 128, { fit: 'fill' }).raw().toBuffer();
  const rgbB = await sharp(jpeg70).removeAlpha().resize(128, 128, { fit: 'fill' }).raw().toBuffer();
  const N = 20;
  const tJs0 = performance.now();
  for (let i = 0; i < N; i += 1) strongMetricsJsReference(rgbA, rgbB);
  const jsMs = performance.now() - tJs0;

  // Warm + measure native path via verifyStrongDuplicate.compareRgb
  verifyStrongDuplicate.compareRgb(rgbA, rgbB);
  const tRs0 = performance.now();
  for (let i = 0; i < N; i += 1) verifyStrongDuplicate.compareRgb(rgbA, rgbB);
  const rsMs = performance.now() - tRs0;
  assert.ok(rsMs <= jsMs * 0.7, `Rust strong.node must be >=30% faster than JS (rust=${rsMs.toFixed(2)}ms, js=${jsMs.toFixed(2)}ms)`);
});

test('dedup-step3 严格同平台边界负例（直连 + 传递性）：同平台非 MD5 绝不自动合并/隐藏/跳过下载', async (t) => {
  const { db, libRoot, identityRepo, libraryRepo, crawlRepo, simStores, waterfall } = makeEnv(t);
  const artistId = identityRepo.createArtist({ status: 'confirmed' });
  identityRepo.setSelection(artistId, true);
  identityRepo.addName({ artistId, name: 'Beta', kind: 'current', source: 'P' });
  const round = crawlRepo.createRound({ batchId: 'b-same', kind: 'incremental', startedAt: 1 });
  const admission = createAdmission(db);

  // 同平台两张 TWITTER（不同 MD5，甚至图完全相同但 MD5 不同）
  const tw1 = admission.admitSourceRecord({ source: 'TWITTER', sourcePid: '701!1', resolution: '320x400', contentKey: 'md5_tw1' }, { now: 1 });
  const tw2 = admission.admitSourceRecord({ source: 'TWITTER', sourcePid: '702!1', resolution: '320x400', contentKey: 'md5_tw2' }, { now: 2 });
  // 同平台两页 P（p0、p1）+ 跨平台桥接 BLUESKY（用于验证传递性边界：P p0 <-> BLUESKY <-> P p1 不得合并 P p0 与 P p1）
  const pMulti = admission.admitSourceRecord({
    source: 'P', sourcePid: '900', originUrl: 'https://www.pixiv.net/artworks/900',
    pages: [{ contentKey: 'md5_p0', resolution: '320x400' }, { contentKey: 'md5_p1', resolution: '320x400' }],
  }, { now: 3 });
  const bsky = admission.admitSourceRecord({ source: 'BLUESKY', sourcePid: 'b.test~1!1', resolution: '320x400', contentKey: 'md5_bsky' }, { now: 4 });

  for (const [source, workId] of [['TWITTER', tw1.workId], ['TWITTER', tw2.workId], ['P', pMulti.workId], ['BLUESKY', bsky.workId]]) {
    const rw = crawlRepo.recordWork({ roundId: round.id, source, workId, artistId, releaseState: 'candidate', now: 5 });
    crawlRepo.setWorkReleaseState(rw.id, 'released');
  }

  const baseImg = await makeIllustration(1);
  // 写入 similarity_pair match（含同平台 TWITTER <-> TWITTER）
  simStores.pairs.savePairFacts([
    { artistId, roundId: null, workId: tw1.workId, pageKey: null, peerWorkId: tw2.workId, peerPageKey: null, pairResult: 'match', pairState: 'completed', pairOrigin: 'new' },
    { artistId, roundId: null, workId: pMulti.workId, pageKey: 'p0', peerWorkId: bsky.workId, peerPageKey: null, pairResult: 'match', pairState: 'completed', pairOrigin: 'new' },
    { artistId, roundId: null, workId: pMulti.workId, pageKey: 'p1', peerWorkId: bsky.workId, peerPageKey: null, pairResult: 'match', pairState: 'completed', pairOrigin: 'new' },
  ]);

  const reconciler = createStrongDedupReconciler({
    db,
    dedupStore: simStores.dedup,
    factsOf: async () => [{ coverState: 'available', cover: baseImg }, { coverState: 'available', cover: baseImg }],
  });
  await reconciler.reconcileArtist(artistId);

  // 1. 同平台 TWITTER <-> TWITTER 绝不写入 strong_dup
  const allLinks = simStores.ports.read.listDedupLinks(artistId);
  assert.equal(
    allLinks.some((l) => (l.workId === tw1.workId && l.peerWorkId === tw2.workId) || (l.workId === tw2.workId && l.peerWorkId === tw1.workId)),
    false,
    'same-platform pair must NEVER be saved as strong_dup',
  );

  // 2. 即使强行写入一条违规的同平台 strong_dup，瀑布流投影也绝不隐藏同平台卡片
  simStores.dedup.saveDecision({
    artistId, workId: tw1.workId, pageKey: null, peerWorkId: tw2.workId, peerPageKey: null,
    decision: 'strong_dup', basis: 'strong_visual_v1',
  });
  const cards = waterfall.view.buildView().items;
  const twCards = cards.filter((c) => c.workId === tw1.workId || c.workId === tw2.workId);
  assert.equal(twCards.length, 2, 'same-platform non-MD5 cards must BOTH remain visible in waterfall');

  // 3. 传递性负例：P p0 与 P p1 共享平台 P，即使都与 BLUESKY 强同图，也不得把 P p0 和 P p1 合成 1 张卡
  const pCards = cards.filter((c) => c.workId === pMulti.workId);
  assert.equal(pCards.length, 2, 'P p0 and P p1 must NEVER transitively collapse via BLUESKY');

  // 4. 下载层负例：tw1 已落盘时，下载 tw2（同平台不同 MD5）绝不跳过
  const artistFolder = path.join(libRoot, 'Beta');
  fs.mkdirSync(artistFolder, { recursive: true });
  fs.writeFileSync(path.join(artistFolder, 'TWITTER_701!1 Beta.png'), baseImg);
  libraryRepo.upsertFile({
    artistId, relPath: 'Beta/TWITTER_701!1 Beta.png', present: 1, owned: 1,
    contentKey: 'md5_tw1', versionId: tw1.versionIds[0],
  });
  const download = createDownloadDomain({
    db,
    library: { repo: libraryRepo, pathConfig: { root: () => libRoot, packageRoot: () => path.join(libRoot, 'pkg') } },
    identityRepo,
    waterfallOf: () => waterfall.repository,
    clients: () => ({
      fetchPosts: async () => ({ ok: true, works: [{ fileUrl: 'https://cdn.test/702.png', extension: 'png', width: 320, height: 400 }] }),
    }),
    clock: () => 1000,
    headersOf: () => ({}),
    pending: { intake: () => false, onTaskSettled: () => {}, discardForArtist: () => {} },
    transfer: async () => ({ bytes: baseImg, complete: true }),
  });
  t.after(() => download.stop());
  const reqTw2 = await download.requestCard({ workId: tw2.workId, pageKey: null });
  assert.equal(reqTw2.created, true, 'same-platform non-MD5 tw2 must NOT be skipped when tw1 is on disk');
});

test('dedup-step3 跨平台多图精确对页（y1-p1-d1 / y2-p2-d2）+ 瀑布流保留全源 + 下载层去重不重下', async (t) => {
  const { db, libRoot, identityRepo, libraryRepo, crawlRepo, simStores, waterfall } = makeEnv(t);
  const artistId = identityRepo.createArtist({ status: 'confirmed' });
  identityRepo.setSelection(artistId, true);
  identityRepo.addName({ artistId, name: 'Gamma', kind: 'current', source: 'P' });
  const round = crawlRepo.createRound({ batchId: 'b-multi', kind: 'incremental', startedAt: 1 });
  const admission = createAdmission(db);

  const img1 = await makeIllustration(1);
  const img2 = await makeIllustration(2);
  const img1Jpg = await sharp(img1).jpeg({ quality: 72 }).toBuffer();
  const img2Webp = await sharp(img2).webp({ quality: 72 }).toBuffer();

  // P 两页作品 + 无 _pN 且重压的 Y1/D1(对应 p0)、Y2/TWITTER2(对应 p1)
  const p = admission.admitSourceRecord({
    source: 'P', sourcePid: '3000', originUrl: 'https://www.pixiv.net/artworks/3000',
    pages: [{ contentKey: null, resolution: '320x400' }, { contentKey: null, resolution: '320x400' }],
  }, { now: 1 });
  const y1 = admission.admitSourceRecord({ source: 'Y', sourcePid: 'y1', contentKey: 'md5_y1', resolution: '320x400' }, { now: 2 });
  const d1 = admission.admitSourceRecord({ source: 'D', sourcePid: 'd1', contentKey: 'md5_d1', resolution: '320x400' }, { now: 3 });
  const y2 = admission.admitSourceRecord({ source: 'Y', sourcePid: 'y2', contentKey: 'md5_y2', resolution: '320x400' }, { now: 4 });
  const tw2 = admission.admitSourceRecord({ source: 'TWITTER', sourcePid: 'tw2!1', contentKey: null, resolution: '320x400' }, { now: 5 });

  for (const [source, workId] of [['P', p.workId], ['Y', y1.workId], ['D', d1.workId], ['Y', y2.workId], ['TWITTER', tw2.workId]]) {
    const rw = crawlRepo.recordWork({ roundId: round.id, source, workId, artistId, releaseState: 'candidate', now: 6 });
    crawlRepo.setWorkReleaseState(rw.id, 'released');
  }

  const coverByKey = new Map([
    [`${p.workId}#p0`, img1],
    [`${y1.workId}#`, img1Jpg],
    [`${d1.workId}#`, img1Jpg],
    [`${p.workId}#p1`, img2],
    [`${y2.workId}#`, img2Webp],
    [`${tw2.workId}#`, img2Webp],
  ]);

  simStores.pairs.savePairFacts([
    { artistId, roundId: null, workId: p.workId, pageKey: 'p0', peerWorkId: y1.workId, peerPageKey: null, pairResult: 'match', pairState: 'completed', pairOrigin: 'new' },
    { artistId, roundId: null, workId: p.workId, pageKey: 'p0', peerWorkId: d1.workId, peerPageKey: null, pairResult: 'match', pairState: 'completed', pairOrigin: 'new' },
    { artistId, roundId: null, workId: p.workId, pageKey: 'p1', peerWorkId: y2.workId, peerPageKey: null, pairResult: 'match', pairState: 'completed', pairOrigin: 'new' },
    { artistId, roundId: null, workId: p.workId, pageKey: 'p1', peerWorkId: tw2.workId, peerPageKey: null, pairResult: 'match', pairState: 'completed', pairOrigin: 'new' },
  ]);

  const reconciler = createStrongDedupReconciler({
    db,
    dedupStore: simStores.dedup,
    factsOf: async (pair) => [
      { coverState: 'available', cover: coverByKey.get(`${pair.workId}#${pair.pageKey ?? ''}`) },
      { coverState: 'available', cover: coverByKey.get(`${pair.peerWorkId}#${pair.peerPageKey ?? ''}`) },
    ],
  });
  await reconciler.reconcileArtist(artistId);

  // 瀑布流恰剩 2 张卡：p0（含 P+Y+D）与 p1（含 P+Y+TWITTER），两页不混、不重复
  const cards = waterfall.view.buildView().items;
  assert.equal(cards.length, 2, '5 works across 2 pages must fold into exactly 2 page cards');
  const card0 = cards.find((c) => c.workId === p.workId && c.pageKey === 'p0');
  const card1 = cards.find((c) => c.workId === p.workId && c.pageKey === 'p1');
  assert.ok(card0 && card1, 'P p0 and P p1 must be chosen as highest-priority representatives');
  assert.deepEqual(card0.sources.map((s) => s.source).sort(), ['D', 'P', 'Y'], 'p0 must preserve all sources y1-p1-d1');
  assert.deepEqual(card1.sources.map((s) => s.source).sort(), ['P', 'TWITTER', 'Y'], 'p1 must preserve all sources y2-p2-tw2');

  // 下载层感知图片大集合：P p1 已落盘时，请求下载 TWITTER tw2!1（不同 MD5）必须跳过并返回 local_complete
  const artistFolder = path.join(libRoot, 'Gamma');
  fs.mkdirSync(artistFolder, { recursive: true });
  fs.writeFileSync(path.join(artistFolder, 'P_3000_p1 Gamma.png'), img2);
  const p1Ver = db.prepare("SELECT id FROM work_version WHERE work_id = ? AND source = 'P' AND page_key = 'p1'").get(p.workId);
  libraryRepo.upsertFile({
    artistId, relPath: 'Gamma/P_3000_p1 Gamma.png', present: 1, owned: 1,
    contentKey: 'md5_p1_png', versionId: p1Ver.id,
  });

  const download = createDownloadDomain({
    db,
    library: { repo: libraryRepo, pathConfig: { root: () => libRoot, packageRoot: () => path.join(libRoot, 'pkg') } },
    identityRepo,
    waterfallOf: () => waterfall.repository,
    clients: () => ({
      fetchPosts: async () => ({ ok: true, works: [{ fileUrl: 'https://cdn.test/tw2.webp', extension: 'webp', width: 320, height: 400 }] }),
    }),
    clock: () => 1000,
    headersOf: () => ({}),
    pending: { intake: () => false, onTaskSettled: () => {}, discardForArtist: () => {} },
    transfer: async () => ({ bytes: img2Webp, complete: true }),
  });
  t.after(() => download.stop());
  const reqTw2 = await download.requestCard({ workId: tw2.workId, pageKey: null });
  assert.equal(reqTw2.created, false, 'cross-platform strong_dup peer tw2 must NOT duplicate download when P p1 is already on disk');
  assert.equal(reqTw2.reason, 'local_complete');

  // 人工拆分（manual_separated）阻止自动合并；人工确认合并（manual_merged）允许显式合并
  simStores.dedup.saveDecision({
    artistId, workId: p.workId, pageKey: 'p1', peerWorkId: tw2.workId, peerPageKey: null,
    decision: 'manual_separated', basis: 'manual',
  });
  const afterSeparate = waterfall.view.buildView().items;
  assert.equal(afterSeparate.length, 3, 'manual_separated must split tw2 back into its own card');

  // 严格模式下同集合已下载主图（P p1 在盘）隐藏同集合未下载他站（y2）
  const strictItems = waterfall.view.buildView({ strict: 'strict' }).items;
  assert.equal(
    strictItems.some((c) => c.workId === y2.workId),
    false,
    'strict mode must hide undownloaded strong_dup peer y2 when P p1 is already downloaded on disk',
  );

  // 下载在途去重：P p0 在途下载（queued）时，请求下载同集合 y1 返回 task_exists 不重复建单
  const reqP0 = await download.requestCard({ workId: d1.workId, pageKey: null });
  assert.equal(reqP0.created, true, 'first member d1 of undownloaded Image Set p0 creates download task');
  const reqY1 = await download.requestCard({ workId: y1.workId, pageKey: null });
  assert.equal(reqY1.created, false, 'second member y1 of same Image Set must NOT create duplicate task while d1 is active');
  assert.equal(reqY1.reason, 'task_exists');
});
