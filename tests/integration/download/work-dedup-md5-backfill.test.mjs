// 先红后绿（第 2 步：落盘真实 MD5 回填层）：
// 1. 一手站原图下载落盘算出真实 MD5 后，回填 work_version.content_key；
// 2. 自动触发同 work 内 page_key IS NULL 待定页精确对碰（补齐 page_key + page_basis='md5_equal'）；
// 3. 自动触发同画师跨源（跨 work）MD5 精确对碰，写入图片大集合，瀑布流合并且下载层不重下；
// 4. 负例：有损替代版（lossy=1）不得回填 content_key；不同画师不得跨画师建立集合连接。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAdmission } from '../../../src/server/platform/works/admission.js';
import { createContentKeyBackfill } from '../../../src/server/platform/works/content-key-backfill.js';
import { createDownloadDomain } from '../../../src/server/download/domain.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createLibraryRepository } from '../../../src/server/library/repository.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { contentKeyOfBytes } from '../../../src/server/library/content-key.js';

function makeEnv(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-md5-bf-'));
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

async function samplePng(color) {
  return sharp({ create: { width: 32, height: 32, channels: 3, background: color } }).png().toBuffer();
}

test('dedup-step2 一手原图落盘回填 MD5 并解开同 work 待定页（page_key IS NULL → p1 / md5_equal）', async (t) => {
  const { db, libRoot, identityRepo, libraryRepo, crawlRepo, waterfall } = makeEnv(t);
  const artistId = identityRepo.createArtist({ status: 'confirmed' });
  identityRepo.addName({ artistId, name: 'Alpha', kind: 'current', source: 'P' });
  const round = crawlRepo.createRound({ batchId: 'b1', kind: 'incremental', startedAt: 1 });
  const bytesP1 = await samplePng({ r: 220, g: 80, b: 90 });
  const md5P1 = contentKeyOfBytes(bytesP1);

  const admission = createAdmission(db);
  const p = admission.admitSourceRecord({
    source: 'P',
    sourcePid: '777',
    originUrl: 'https://www.pixiv.net/artworks/777',
    pages: [{ contentKey: null, resolution: '32x32' }, { contentKey: null, resolution: '32x32' }],
  }, { now: 1 });
  const gPending = admission.admitSourceRecord({
    source: 'G',
    sourcePid: '3001',
    contentKey: md5P1,
    originUrl: 'https://www.pixiv.net/artworks/777',
  }, { now: 2 });
  assert.equal(gPending.workId, p.workId);
  assert.equal(gPending.result, 'work_linked_page_pending');
  const rw = crawlRepo.recordWork({ roundId: round.id, source: 'P', workId: p.workId, artistId, releaseState: 'candidate', now: 3 });
  crawlRepo.setWorkReleaseState(rw.id, 'released');

  const done = Promise.withResolvers();
  const download = createDownloadDomain({
    db,
    library: { repo: libraryRepo, pathConfig: { root: () => libRoot, packageRoot: () => path.join(libRoot, 'pkg') } },
    identityRepo,
    waterfallOf: () => waterfall.repository,
    clients: (source) => ({
      origin: 'https://www.pixiv.net',
      fetchIllustPages: async () => ({
        ok: true,
        pages: [
          { originUrl: 'https://i.pximg.net/img-original/img/2026/01/01/777_p0.png', width: 32, height: 32 },
          { originUrl: 'https://i.pximg.net/img-original/img/2026/01/01/777_p1.png', width: 32, height: 32 },
        ],
      }),
    }),
    clock: () => 1000,
    headersOf: () => ({}),
    pending: { intake: () => false, onTaskSettled: () => {}, discardForArtist: () => {} },
    transfer: async () => ({ bytes: bytesP1, complete: true }),
    publish: (ev) => { if (ev?.kind === 'task' && ev.status === 'done') done.resolve(); },
  });
  // Inject usable Pixiv session via test helper or directly backfill via download completion
  // Since session('P') requires platform_account, test createContentKeyBackfill directly AND via worker onWritten:
  t.after(() => download.stop());

  // 同时验证真实 download worker 落盘链路（onWritten -> contentKeyBackfill.backfill）：
  // 下载 TWITTER 原图落盘算出真实 MD5，自动回填 work_version.content_key 并与同画师同 MD5 的 D 站作品建立集合。
  const twBytes = await samplePng({ r: 40, g: 160, b: 220 });
  const twMd5 = contentKeyOfBytes(twBytes);
  const tw = admission.admitSourceRecord({
    source: 'TWITTER', sourcePid: '88001!1', originUrl: 'https://x.com/i/status/88001', resolution: '32x32',
  }, { now: 4 });
  const dPeer = admission.admitSourceRecord({
    source: 'D', sourcePid: 'd88001', contentKey: twMd5, resolution: '32x32',
  }, { now: 5 });
  for (const [source, workId] of [['TWITTER', tw.workId], ['D', dPeer.workId]]) {
    const row = crawlRepo.recordWork({ roundId: round.id, source, workId, artistId, releaseState: 'candidate', now: 6 });
    crawlRepo.setWorkReleaseState(row.id, 'released');
  }
  const doneTw = Promise.withResolvers();
  const dlTw = createDownloadDomain({
    db,
    library: { repo: libraryRepo, pathConfig: { root: () => libRoot, packageRoot: () => path.join(libRoot, 'pkg') } },
    identityRepo,
    waterfallOf: () => waterfall.repository,
    clients: () => ({
      fetchPosts: async () => ({
        ok: true,
        works: [{ fileUrl: 'https://cdn.test/tw88001.png', extension: 'png', width: 32, height: 32 }],
      }),
    }),
    clock: () => 1000,
    headersOf: () => ({}),
    pending: { intake: () => false, onTaskSettled: () => {}, discardForArtist: () => {} },
    transfer: async () => ({ bytes: twBytes, complete: true }),
    publish: () => {
      const doneRow = db.prepare("SELECT status FROM download_task WHERE work_id = ? AND status = 'completed'").get(tw.workId);
      if (doneRow) doneTw.resolve();
    },
  });
  t.after(() => dlTw.stop());
  dlTw.start();
  const req = await dlTw.requestCard({ workId: tw.workId, pageKey: null });
  assert.equal(req.created, true);
  await doneTw.promise;

  const twAfter = db.prepare('SELECT content_key FROM work_version WHERE id = ?').get(tw.versionIds[0]);
  assert.equal(twAfter.content_key, twMd5, 'download worker onWritten must backfill TWITTER work_version.content_key');
  const dedupRow = db.prepare("SELECT decision FROM work_dedup_pair WHERE artist_id = ? AND decision = 'md5_equal'").get(artistId);
  assert.equal(dedupRow?.decision, 'md5_equal', 'download worker MD5 backfill must link TWITTER <-> D in work_dedup_pair');

  const p1Version = db.prepare("SELECT id FROM work_version WHERE work_id = ? AND source = 'P' AND page_key = 'p1'").get(p.workId);
  const backfill = createContentKeyBackfill(db);
  const res = backfill.backfill({
    versionId: p1Version.id,
    workId: p.workId,
    source: 'P',
    sourcePid: '777',
    pageKey: 'p1',
    contentKey: md5P1,
    artistId,
  });
  assert.equal(res.updated, true, 'P p1 work_version.content_key must be backfilled');
  assert.equal(res.resolvedPending, 1, 'G pending row must be resolved to p1');

  const p1After = db.prepare('SELECT content_key FROM work_version WHERE id = ?').get(p1Version.id);
  assert.equal(p1After.content_key, md5P1);
  const gAfter = db.prepare("SELECT page_key, page_basis FROM work_version WHERE source = 'G' AND source_pid = '3001'").get();
  assert.equal(gAfter.page_key, 'p1');
  assert.equal(gAfter.page_basis, 'md5_equal');
});

test('dedup-step2 同画师跨源（跨 work）真实 MD5 回填对碰 + 负例（lossy 不回填、异画师不跨连）', async (t) => {
  const { db, identityRepo, crawlRepo, simStores, waterfall } = makeEnv(t);
  const artist1 = identityRepo.createArtist({ status: 'confirmed' });
  const artist2 = identityRepo.createArtist({ status: 'confirmed' });
  identityRepo.setSelection(artist1, true);
  const round = crawlRepo.createRound({ batchId: 'b2', kind: 'incremental', startedAt: 1 });
  const md5 = '0123456789abcdef0123456789abcdef';

  const admission = createAdmission(db);
  const tw = admission.admitSourceRecord({
    source: 'TWITTER', sourcePid: '5001!1', originUrl: 'https://x.com/i/status/5001', resolution: '100x100',
  }, { now: 1 });
  const bsky = admission.admitSourceRecord({
    source: 'BLUESKY', sourcePid: 'a.bsky.social~x1!1', originUrl: 'https://bsky.app/profile/a.bsky.social/post/x1', resolution: '100x100',
  }, { now: 2 });
  const otherArtistWork = admission.admitSourceRecord({
    source: 'D', sourcePid: '9999', contentKey: md5, resolution: '100x100',
  }, { now: 3 });

  for (const [artistId, source, workId] of [
    [artist1, 'TWITTER', tw.workId],
    [artist1, 'BLUESKY', bsky.workId],
    [artist2, 'D', otherArtistWork.workId],
  ]) {
    const rw = crawlRepo.recordWork({ roundId: round.id, source, workId, artistId, releaseState: 'candidate', now: 4 });
    crawlRepo.setWorkReleaseState(rw.id, 'released');
  }

  const backfill = createContentKeyBackfill(db);
  // 负例：lossy=1 不得回填
  const lossyRes = backfill.backfill({
    versionId: tw.versionIds[0], workId: tw.workId, source: 'TWITTER', sourcePid: '5001!1',
    pageKey: null, contentKey: md5, artistId: artist1, lossy: 1,
  });
  assert.equal(lossyRes.updated, false, 'lossy alternate must NOT backfill work_version.content_key');
  assert.equal(db.prepare('SELECT content_key FROM work_version WHERE id = ?').get(tw.versionIds[0]).content_key, null);

  // 正常原图落盘回填 TWITTER，再回填 BLUESKY
  const r1 = backfill.backfill({
    versionId: tw.versionIds[0], workId: tw.workId, source: 'TWITTER', sourcePid: '5001!1',
    pageKey: null, contentKey: md5, artistId: artist1,
  });
  assert.equal(r1.updated, true);
  assert.equal(r1.crossWorkMatches.length, 0, 'different artist work must NOT cross-match');

  const r2 = backfill.backfill({
    versionId: bsky.versionIds[0], workId: bsky.workId, source: 'BLUESKY', sourcePid: 'a.bsky.social~x1!1',
    pageKey: null, contentKey: md5, artistId: artist1,
  });
  assert.equal(r2.updated, true);
  assert.equal(r2.crossWorkMatches.length, 1, 'same-artist cross-source MD5 must match TWITTER <-> BLUESKY');
  assert.equal(r2.crossWorkMatches[0].peerWorkId, tw.workId);

  // work_dedup_pair 持久化精确 MD5 集合连接（且不包含 artist2）
  const links = simStores.ports.read.listDedupLinks(artist1);
  assert.equal(links.length, 1);
  assert.equal(links[0].decision, 'md5_equal');

  // 瀑布流折叠为 1 张卡并保留双方来源
  const cards = waterfall.view.buildView().items;
  assert.equal(cards.length, 1, 'same-artist MD5-matched TWITTER + BLUESKY must collapse to 1 card');
  assert.deepEqual(cards[0].sources.map((s) => s.source).sort(), ['BLUESKY', 'TWITTER']);
});
