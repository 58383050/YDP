// 历史存量数据一次性去重回补（Phase 1 在盘原图 MD5 回填 + Phase 2 历史回链页级归同）
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAdmission } from '../../../src/server/platform/works/admission.js';
import { createContentKeyBackfill } from '../../../src/server/platform/works/content-key-backfill.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createLibraryRepository } from '../../../src/server/library/repository.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createStrongDedupReconciler } from '../../../src/server/similarity/dedup-reconciler.js';
import { createDownloadDomain } from '../../../src/server/download/domain.js';
import { contentKeyOfBytes } from '../../../src/server/library/content-key.js';
import { createHistoricalDedupBackfill } from '../../../src/server/similarity/dedup-backfill.js';

function makeEnv(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-dedup-meta-'));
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

function insertLegacyWork(db, { source, sourcePid, originUrl = null, contentKey = null, resolution = '320x400', pageKey = null, pageBasis = null, imageCount = null, now = 1 }) {
  const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(now).lastInsertRowid);
  db.prepare(
    `INSERT INTO work_source (work_id, source, source_pid, status, origin_url, image_count)
     VALUES (?, ?, ?, 'available', ?, ?)`,
  ).run(workId, source, sourcePid, originUrl, imageCount);
  const versionId = Number(db.prepare(
    `INSERT INTO work_version (work_id, source, source_pid, resolution, content_key, page_key, page_basis, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(workId, source, sourcePid, resolution, contentKey, pageKey, pageBasis, now).lastInsertRowid);
  return { workId, versionId };
}

async function samplePng(r = 200) {
  return sharp({ create: { width: 32, height: 32, channels: 3, background: { r, g: 120, b: 180 } } }).png().toBuffer();
}

test('hist-backfill-1 历史在盘原图真实 MD5 回填 + 解开同 work 待定页 + 负例（lossy/absent/异画师/转无损重下）', async (t) => {
  const { db, identityRepo, libraryRepo, crawlRepo, simStores, waterfall } = makeEnv(t);
  const artist1 = identityRepo.createArtist({ status: 'confirmed' });
  const artist2 = identityRepo.createArtist({ status: 'confirmed' });
  identityRepo.setSelection(artist1, true);
  const round = crawlRepo.createRound({ batchId: 'hist-md5', kind: 'incremental', startedAt: 1 });
  const admission = createAdmission(db);

  const md5P1 = contentKeyOfBytes(await samplePng(210));
  const twMd5 = '11223344556677889900aabbccddeeff';
  const lossyMd5 = 'ffeeddccbbaa00998877665544332211';
  const absentMd5 = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
  const upgradedMd5 = '00112233445566778899aabbccddeeff';

  const p = admission.admitSourceRecord({
    source: 'P', sourcePid: '777', originUrl: 'https://www.pixiv.net/artworks/777',
    pages: [{ contentKey: null, resolution: '32x32' }, { contentKey: null, resolution: '32x32' }],
  }, { now: 1 });
  const gPending = admission.admitSourceRecord({
    source: 'G', sourcePid: '3001', contentKey: md5P1, originUrl: 'https://www.pixiv.net/artworks/777',
  }, { now: 2 });
  assert.equal(gPending.workId, p.workId);
  const p1Ver = db.prepare("SELECT id FROM work_version WHERE work_id = ? AND source = 'P' AND page_key = 'p1'").get(p.workId);
  libraryRepo.upsertFile({ artistId: artist1, relPath: 'A1/777 p1 A1.png', present: 1, owned: 1, contentKey: md5P1, versionId: p1Ver.id });
  db.prepare(
    `INSERT INTO download_task (artist_id, work_id, page_index, source, url, ext, target_rel_path, content_key, version_id, lossy, status, run_epoch, created_at, updated_at)
     VALUES (?, ?, 1, 'P', 'https://p/777_p1.png', 'png', 'A1/777 p1 A1.png', ?, ?, 0, 'completed', 1, 1, 1)`,
  ).run(artist1, p.workId, md5P1, p1Ver.id);

  const tw = insertLegacyWork(db, { source: 'TWITTER', sourcePid: '88001!1', originUrl: 'https://x.com/i/status/88001' });
  const bsky = insertLegacyWork(db, { source: 'BLUESKY', sourcePid: 'a.bsky.social~x1!1', originUrl: 'https://bsky.app/profile/a.bsky.social/post/x1' });
  libraryRepo.upsertFile({ artistId: artist1, relPath: 'A1/TWITTER_88001!1 A1.png', present: 1, owned: 1, contentKey: twMd5, versionId: tw.versionId });
  libraryRepo.upsertFile({ artistId: artist1, relPath: 'A1/BLUESKY_a.bsky.social~x1!1 A1.png', present: 1, owned: 1, contentKey: twMd5, versionId: bsky.versionId });

  // 负例：lossy=1 不回填；present=0 不回填；先 lossy=1 后改下无损 lossy=0 允许回填
  const pawooLossy = insertLegacyWork(db, { source: 'PAWOO', sourcePid: '9001!1' });
  libraryRepo.upsertFile({ artistId: artist1, relPath: 'A1/PAWOO_9001!1 A1.jpg', present: 1, owned: 1, contentKey: lossyMd5, versionId: pawooLossy.versionId });
  db.prepare(
    `INSERT INTO download_task (artist_id, work_id, page_index, source, url, ext, target_rel_path, content_key, version_id, lossy, status, run_epoch, created_at, updated_at)
     VALUES (?, ?, 0, 'PAWOO', 'https://pawoo/9001.jpg', 'jpg', 'A1/PAWOO_9001!1 A1.jpg', ?, ?, 1, 'completed', 1, 1, 1)`,
  ).run(artist1, pawooLossy.workId, lossyMd5, pawooLossy.versionId);

  const twUpgraded = insertLegacyWork(db, { source: 'TWITTER', sourcePid: '7001!1' });
  libraryRepo.upsertFile({ artistId: artist1, relPath: 'A1/TWITTER_7001!1 A1.png', present: 1, owned: 1, contentKey: upgradedMd5, versionId: twUpgraded.versionId });
  db.prepare(
    `INSERT INTO download_task (artist_id, work_id, page_index, source, url, ext, target_rel_path, content_key, version_id, lossy, status, run_epoch, created_at, updated_at)
     VALUES (?, ?, 0, 'TWITTER', 'https://tw/7001.jpg', 'jpg', 'A1/TWITTER_7001!1 A1.png', 'oldlossy', ?, 1, 'completed', 1, 1, 1)`,
  ).run(artist1, twUpgraded.workId, twUpgraded.versionId);
  db.prepare(
    `INSERT INTO download_task (artist_id, work_id, page_index, source, url, ext, target_rel_path, content_key, version_id, lossy, status, run_epoch, created_at, updated_at)
     VALUES (?, ?, 0, 'TWITTER', 'https://tw/7001.png', 'png', 'A1/TWITTER_7001!1 A1.png', ?, ?, 0, 'completed', 2, 2, 2)`,
  ).run(artist1, twUpgraded.workId, upgradedMd5, twUpgraded.versionId);

  const lofterAbsent = insertLegacyWork(db, { source: 'LOFTER', sourcePid: 'a~1_2!1' });
  libraryRepo.upsertFile({ artistId: artist1, relPath: 'A1/LOFTER_a~1_2!1 A1.png', present: 0, owned: 1, contentKey: absentMd5, versionId: lofterAbsent.versionId });
  const otherArtistD = insertLegacyWork(db, { source: 'D', sourcePid: 'd9999', contentKey: twMd5 });

  for (const [artistId, source, workId] of [
    [artist1, 'P', p.workId], [artist1, 'TWITTER', tw.workId], [artist1, 'BLUESKY', bsky.workId],
    [artist1, 'PAWOO', pawooLossy.workId], [artist1, 'TWITTER', twUpgraded.workId],
    [artist1, 'LOFTER', lofterAbsent.workId], [artist2, 'D', otherArtistD.workId],
  ]) {
    releaseWork(crawlRepo, round.id, source, workId, artistId);
  }

  assert.equal(waterfall.repository.cardsOf(artist1).filter((c) => c.workId === p.workId).length, 3);
  assert.equal(simStores.ports.read.listDedupLinks(artist1).length, 0);

  const reconciler = createStrongDedupReconciler({ db, dedupStore: simStores.dedup, factsOf: null });
  const backfill = createHistoricalDedupBackfill({
    db, dedupStore: simStores.dedup, reconciler,
    contentKeyBackfill: createContentKeyBackfill(db, { clock: () => 2000, dedupStore: simStores.dedup }),
    listSelection: () => identityRepo.listSelection(),
    factsOf: async () => [],
    clock: () => 2000,
    yieldMs: 0,
  });

  const res = await backfill.run();
  assert.equal(res.skipped, false);
  assert.equal(res.paused, false);
  assert.equal(res.done, true);

  assert.equal(db.prepare('SELECT content_key FROM work_version WHERE id = ?').get(p1Ver.id).content_key, md5P1);
  const gAfter = db.prepare("SELECT page_key, page_basis FROM work_version WHERE source = 'G' AND source_pid = '3001'").get();
  assert.equal(gAfter.page_key, 'p1');
  assert.equal(gAfter.page_basis, 'md5_equal');
  const pCardsAfter = waterfall.view.buildView({ strict: null }).items.filter((c) => c.workId === p.workId);
  assert.equal(pCardsAfter.length, 2);
  assert.deepEqual(pCardsAfter.find((c) => c.pageKey === 'p1').sources.map((s) => s.source).sort(), ['G', 'P']);

  assert.equal(db.prepare('SELECT content_key FROM work_version WHERE id = ?').get(tw.versionId).content_key, twMd5);
  assert.equal(db.prepare('SELECT content_key FROM work_version WHERE id = ?').get(bsky.versionId).content_key, twMd5);
  assert.equal(db.prepare('SELECT content_key FROM work_version WHERE id = ?').get(twUpgraded.versionId).content_key, upgradedMd5);
  assert.equal(simStores.ports.read.listDedupLinks(artist1).some((l) => l.decision === 'md5_equal'), true);
  assert.equal(simStores.ports.read.listDedupLinks(artist2).length, 0);
  const twBskyCards = waterfall.view.buildView({ strict: null }).items.filter((c) => c.workId === tw.workId || c.workId === bsky.workId);
  assert.equal(twBskyCards.length, 1);
  assert.deepEqual(twBskyCards[0].sources.map((s) => s.source).sort(), ['BLUESKY', 'TWITTER']);

  assert.equal(db.prepare('SELECT content_key FROM work_version WHERE id = ?').get(pawooLossy.versionId).content_key, null);
  assert.equal(db.prepare('SELECT content_key FROM work_version WHERE id = ?').get(lofterAbsent.versionId).content_key, null);
});

test('hist-backfill-2 历史 G/R34 Pixiv _pN 与一手回链逻辑归同（不改旧 work_id）+ 同 work _pN + 负例', async (t) => {
  const { db, libRoot, identityRepo, libraryRepo, crawlRepo, simStores, waterfall } = makeEnv(t);
  const artist1 = identityRepo.createArtist({ status: 'confirmed' });
  const artist2 = identityRepo.createArtist({ status: 'confirmed' });
  identityRepo.setSelection(artist1, true);
  identityRepo.addName({ artistId: artist1, name: 'HistB', kind: 'current', source: 'P' });
  const round = crawlRepo.createRound({ batchId: 'hist-bl', kind: 'incremental', startedAt: 1 });
  const admission = createAdmission(db);

  const p = admission.admitSourceRecord({
    source: 'P', sourcePid: '12345', originUrl: 'https://www.pixiv.net/artworks/12345',
    pages: [{ contentKey: null, resolution: '32x32' }, { contentKey: null, resolution: '32x32' }],
  }, { now: 1 });
  // 同 work 下历史 G 带 _p1 但 page_key 为 NULL
  const pSame = admission.admitSourceRecord({
    source: 'P', sourcePid: '4567', originUrl: 'https://www.pixiv.net/artworks/4567',
    pages: [{ contentKey: null, resolution: '32x32' }, { contentKey: null, resolution: '32x32' }],
  }, { now: 1 });
  db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, origin_url) VALUES (?, 'G', 'g4567p1', 'available', 'https://i.pximg.net/img-original/img/2026/01/01/4567_p1.png')").run(pSame.workId);
  db.prepare("INSERT INTO work_version (work_id, source, source_pid, resolution, content_key, page_key, page_basis, created_at) VALUES (?, 'G', 'g4567p1', '32x32', NULL, NULL, NULL, 2)").run(pSame.workId);

  const gP1 = insertLegacyWork(db, { source: 'G', sourcePid: 'g101', originUrl: 'https://i.pximg.net/img-original/img/2026/01/01/12345_p1.png' });
  const r34P1 = insertLegacyWork(db, { source: 'R34', sourcePid: 'r101', originUrl: 'https://i.pximg.net/img-original/img/2026/01/01/12345_p1.png' });
  const gP0Sep = insertLegacyWork(db, { source: 'G', sourcePid: 'g100sep', originUrl: 'https://i.pximg.net/img-original/img/2026/01/01/12345_p0.png' });
  simStores.dedup.saveDecision({
    artistId: artist1, workId: p.workId, pageKey: 'p0', peerWorkId: gP0Sep.workId, peerPageKey: null,
    decision: 'manual_separated', basis: 'manual',
  });

  const gNoP = insertLegacyWork(db, { source: 'G', sourcePid: 'g555', originUrl: 'https://i.pximg.net/img-original/img/2026/01/01/55555_p0.png' });
  const r34NoP = insertLegacyWork(db, { source: 'R34', sourcePid: 'r555', originUrl: 'https://i.pximg.net/img-original/img/2026/01/01/55555_p0.png' });

  const tw1 = insertLegacyWork(db, { source: 'TWITTER', sourcePid: '888!1', originUrl: 'https://x.com/i/status/888', imageCount: 2 });
  const tw2 = insertLegacyWork(db, { source: 'TWITTER', sourcePid: '888!2', originUrl: 'https://x.com/i/status/888', imageCount: 2 });
  const dPhoto2 = insertLegacyWork(db, { source: 'D', sourcePid: 'd8882', originUrl: 'https://x.com/artist/status/888/photo/2' });
  const yNoPhoto = insertLegacyWork(db, { source: 'Y', sourcePid: 'y8880', originUrl: 'https://x.com/artist/status/888' });

  const bsky = insertLegacyWork(db, { source: 'BLUESKY', sourcePid: 'a.bsky.social~k1!1', originUrl: 'https://bsky.app/profile/a.bsky.social/post/k1', imageCount: 1 });
  const gBsky = insertLegacyWork(db, { source: 'G', sourcePid: 'gbsky1', originUrl: 'https://bsky.app/profile/a.bsky.social/post/k1' });
  const bili = insertLegacyWork(db, { source: 'BILIBILI', sourcePid: '777001!1', originUrl: 'https://www.bilibili.com/opus/777001', imageCount: 1 });
  const r34Bili = insertLegacyWork(db, { source: 'R34', sourcePid: 'rbili1', originUrl: 'https://t.bilibili.com/777001' });
  const gOtherArtist = insertLegacyWork(db, { source: 'G', sourcePid: 'gother', originUrl: 'https://i.pximg.net/img-original/img/2026/01/01/12345_p1.png' });

  for (const [artistId, source, workId] of [
    [artist1, 'P', p.workId], [artist1, 'P', pSame.workId],
    [artist1, 'G', gP1.workId], [artist1, 'R34', r34P1.workId], [artist1, 'G', gP0Sep.workId],
    [artist1, 'G', gNoP.workId], [artist1, 'R34', r34NoP.workId],
    [artist1, 'TWITTER', tw1.workId], [artist1, 'TWITTER', tw2.workId], [artist1, 'D', dPhoto2.workId], [artist1, 'Y', yNoPhoto.workId],
    [artist1, 'BLUESKY', bsky.workId], [artist1, 'G', gBsky.workId], [artist1, 'BILIBILI', bili.workId], [artist1, 'R34', r34Bili.workId],
    [artist2, 'G', gOtherArtist.workId],
  ]) {
    releaseWork(crawlRepo, round.id, source, workId, artistId);
  }

  const reconciler = createStrongDedupReconciler({ db, dedupStore: simStores.dedup, factsOf: null });
  const backfill = createHistoricalDedupBackfill({
    db, dedupStore: simStores.dedup, reconciler,
    contentKeyBackfill: createContentKeyBackfill(db, { clock: () => 2000, dedupStore: simStores.dedup }),
    listSelection: () => identityRepo.listSelection(),
    factsOf: async () => [],
    clock: () => 2000,
    yieldMs: 0,
  });
  await backfill.run();

  // 绝不硬改历史旧 work_id；同 work _p1 补齐 page_key
  assert.equal(db.prepare("SELECT work_id FROM work_source WHERE source = 'G' AND source_pid = 'g101'").get().work_id, gP1.workId);
  assert.equal(db.prepare("SELECT work_id FROM work_source WHERE source = 'R34' AND source_pid = 'r101'").get().work_id, r34P1.workId);
  const gSame = db.prepare("SELECT page_key, page_basis FROM work_version WHERE source = 'G' AND source_pid = 'g4567p1'").get();
  assert.equal(gSame.page_key, 'p1');
  assert.equal(gSame.page_basis, 'pximg_p_url');

  const cards = waterfall.view.buildView().items;
  const p1Card = cards.find((c) => c.workId === p.workId && c.pageKey === 'p1');
  assert.deepEqual(p1Card.sources.map((s) => s.source).sort(), ['G', 'P', 'R34']);
  assert.equal(cards.some((c) => c.workId === gP1.workId || c.workId === r34P1.workId), false);
  assert.equal(cards.some((c) => c.workId === gP0Sep.workId), true);
  assert.equal(simStores.dedup.getDecision({ workId: p.workId, pageKey: 'p0', peerWorkId: gP0Sep.workId, peerPageKey: null }).decision, 'manual_separated');

  const noPCards = cards.filter((c) => c.workId === gNoP.workId || c.workId === r34NoP.workId);
  assert.equal(noPCards.length, 1);
  assert.deepEqual(noPCards[0].sources.map((s) => s.source).sort(), ['G', 'R34']);

  const tw2Card = cards.find((c) => c.workId === tw2.workId || c.workId === dPhoto2.workId);
  assert.deepEqual(tw2Card.sources.map((s) => s.source).sort(), ['D', 'TWITTER']);
  assert.equal(cards.some((c) => c.workId === tw1.workId), true);
  assert.equal(cards.some((c) => c.workId === yNoPhoto.workId), true);
  assert.equal(cards.filter((c) => c.workId === bsky.workId || c.workId === gBsky.workId).length, 1);
  assert.equal(cards.filter((c) => c.workId === bili.workId || c.workId === r34Bili.workId).length, 1);
  assert.equal(simStores.ports.read.listDedupLinks(artist2).length, 0);

  // 下载层防重即刻生效
  const folder = path.join(libRoot, 'HistB');
  fs.mkdirSync(folder, { recursive: true });
  const img = await samplePng(180);
  fs.writeFileSync(path.join(folder, '12345 p1 HistB.png'), img);
  const p1Ver = db.prepare("SELECT id FROM work_version WHERE work_id = ? AND source = 'P' AND page_key = 'p1'").get(p.workId);
  libraryRepo.upsertFile({ artistId: artist1, relPath: 'HistB/12345 p1 HistB.png', present: 1, owned: 1, contentKey: 'md5_p1_only', versionId: p1Ver.id });
  const download = createDownloadDomain({
    db,
    library: { repo: libraryRepo, pathConfig: { root: () => libRoot, packageRoot: () => path.join(libRoot, 'pkg') } },
    identityRepo,
    waterfallOf: () => waterfall.repository,
    clients: () => ({ fetchPosts: async () => ({ ok: true, works: [{ fileUrl: 'https://g/101.png', extension: 'png', width: 32, height: 32 }] }) }),
    clock: () => 2000,
    headersOf: () => ({}),
    pending: { intake: () => false, onTaskSettled: () => {}, discardForArtist: () => {} },
    transfer: async () => ({ bytes: img, complete: true }),
  });
  t.after(() => download.stop());
  const reqG = await download.requestCard({ workId: gP1.workId, pageKey: null });
  assert.equal(reqG.created, false);
  assert.equal(reqG.reason, 'local_complete');
});
