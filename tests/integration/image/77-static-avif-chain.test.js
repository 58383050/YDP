// B06 M5 seq 77 (G-CAND-83): 静态 AVIF 全链（嗅探、动图排除、解码探测、尺寸准入、原字节/扩展名保存、高清预览、封面、相似度）。
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { DatabaseSync } from 'node:sqlite';
import {
  sniffContentType,
  isAnimatable,
  decodeProbe,
  ANIMATABLE_EXCLUDED,
} from '../../../src/server/image/format.js';
import { assertOriginalAdmission, assertOriginalFileAdmission } from '../../../src/server/download/size-admission.js';
import { createHdFetcher } from '../../../src/server/preview/hd.js';
import { createPreviewCache } from '../../../src/server/preview/cache.js';
import { createPreviewRoutes } from '../../../src/server/preview/routes.js';
import { createCoverCache } from '../../../src/server/cover/cache.js';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';
import { createCoverRoutes } from '../../../src/server/cover/routes.js';
import { createHandler } from '../../../src/server/http.js';
import { createDownloadRoutes } from '../../../src/server/download/routes.js';
import { isImageFileName } from '../../../src/server/library/naming.js';
import { metricsOfPair } from '../../../src/server/similarity/comparator.js';
import { createSimilarityDomain } from '../../../src/server/wiring/similarity.js';
import { migrate } from '../../../src/server/db.js';
import { listenFree } from '../_listen.js';
import { downloadFixture } from '../../unit/download/_fixture.js';

const servers = [];
afterEach(async () => {
  await Promise.all(servers.splice(0).map((s) => new Promise((r) => s.close(r))));
});

function box(type, payload) {
  const buf = Buffer.alloc(8 + payload.length);
  buf.writeUInt32BE(buf.length, 0);
  buf.write(type, 4, 'ascii');
  payload.copy(buf, 8);
  return buf;
}

function ftyp(major, compat = []) {
  const payload = Buffer.alloc(8 + compat.length * 4);
  payload.write(major, 0, 'ascii');
  payload.writeUInt32BE(0, 4);
  compat.forEach((b, i) => payload.write(b, 8 + i * 4, 'ascii'));
  return box('ftyp', payload);
}

function animatedAvif(kind = 'avis') {
  if (kind === 'moov') {
    return Buffer.concat([ftyp('avif', ['avif', 'mif1']), box('moov', Buffer.alloc(16))]);
  }
  if (kind === 'mif1-avis') {
    return Buffer.concat([ftyp('mif1', ['avis', 'msf1']), box('meta', Buffer.alloc(8))]);
  }
  return Buffer.concat([ftyp('avis', ['avis', 'avif', 'msf1']), box('mdat', Buffer.alloc(8))]);
}

function gif(frames) {
  const parts = [Buffer.from('GIF89a', 'ascii'), Buffer.from([1, 0, 1, 0, 0, 0, 0])];
  for (let i = 0; i < frames; i += 1) {
    parts.push(Buffer.from([0x2c, 0, 0, 0, 0, 1, 0, 1, 0, 0]));
    parts.push(Buffer.from([0x02, 0x02, 0x4c, 0x01, 0x00]));
  }
  parts.push(Buffer.from([0x3b]));
  return Buffer.concat(parts);
}

function webp(chunkId) {
  const riff = Buffer.alloc(12);
  riff.write('RIFF', 0, 'ascii');
  riff.writeUInt32LE(4 + 8 + 6, 4);
  riff.write('WEBP', 8, 'ascii');
  const chunk = Buffer.alloc(14);
  chunk.write(chunkId, 0, 'ascii');
  chunk.writeUInt32LE(6, 4);
  return Buffer.concat([riff, chunk]);
}

async function makeStaticAvif(width = 64, height = 48, seed = 11) {
  const raw = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 3;
      const cell = (((x >> 3) + (y >> 3) + seed) & 1) === 0;
      raw[idx] = cell ? 240 : 15;
      raw[idx + 1] = cell ? 225 : 25;
      raw[idx + 2] = cell ? 200 : 40;
    }
  }
  return sharp(raw, { raw: { width, height, channels: 3 } }).avif({ quality: 65 }).toBuffer();
}

test('77 格式嗅探与动图排除权威：静态 AVIF 识别且放行，动态 AVIF/多帧 GIF/动态 WebP/ugoira 排除', async () => {
  const staticAvif = await makeStaticAvif();
  assert.equal(sniffContentType(staticAvif), 'image/avif');
  assert.equal(isAnimatable({ bytes: staticAvif }), false);

  for (const kind of ['avis', 'mif1-avis', 'moov']) {
    const dyn = animatedAvif(kind);
    assert.equal(sniffContentType(dyn), 'image/avif', `${kind} 仍嗅探为 image/avif`);
    assert.equal(isAnimatable({ bytes: dyn }), true, `${kind} 必须判为动图排除`);
  }

  assert.equal(isAnimatable({ bytes: gif(1) }), false, '静态 GIF 放行');
  assert.equal(isAnimatable({ bytes: gif(3) }), true, '多帧 GIF 排除');
  assert.equal(isAnimatable({ bytes: webp('VP8 ') }), false, '静态 WebP 放行');
  assert.equal(isAnimatable({ bytes: webp('ANIM') }), true, '动态 WebP 排除');
  assert.equal(isAnimatable({ bytes: Buffer.from([0x50, 0x4b, 0x03, 0x04, 0, 0]) }), true, 'ugoira ZIP 排除');
});

test('77 静态 AVIF 解码探测与 1700x770 尺寸准入（缓冲与文件流），动图 AVIF 被拒绝', async (t) => {
  const okAvif = await makeStaticAvif(1700, 770);
  const smallAvif = await makeStaticAvif(1699, 770);

  const probe = await decodeProbe(okAvif, { full: true });
  assert.equal(probe.contentType, 'image/avif');
  assert.equal(probe.width, 1700);
  assert.equal(probe.height, 770);

  await assertOriginalAdmission(okAvif);
  await assert.rejects(() => assertOriginalAdmission(smallAvif), /download_size_rejected/);

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'avif-77-stream-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const filePath = path.join(dir, 'ok.avif');
  fs.writeFileSync(filePath, okAvif);
  await assertOriginalFileAdmission(filePath);

  // 大双帧 GIF（第 2 帧在 64 KiB 之后）：流式下载路径仍必须按动图拒绝
  const rawGif = Buffer.alloc(1700 * 770 * 3);
  for (let i = 0; i < rawGif.length; i += 3) {
    rawGif[i] = (i * 17) % 251;
    rawGif[i + 1] = (i * 31) % 251;
    rawGif[i + 2] = (i * 53) % 251;
  }
  const frame1 = await sharp(rawGif, { raw: { width: 1700, height: 770, channels: 3 } }).gif().toBuffer();
  const largeGif = Buffer.concat([
    frame1.subarray(0, frame1.length - 1),
    Buffer.from([0x2c, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0x02, 0x02, 0x4c, 0x01, 0x00, 0x3b]),
  ]);
  assert.equal(isAnimatable({ bytes: largeGif.subarray(0, 65536) }), false, '64 KiB 前缀尚未包含第 2 帧');
  assert.equal(isAnimatable({ bytes: largeGif }), true, '完整字节包含第 2 帧');
  const twoFramePath = path.join(dir, 'two-frame-large.gif');
  fs.writeFileSync(twoFramePath, largeGif);
  await assert.rejects(
    () => assertOriginalFileAdmission(twoFramePath),
    (err) => err.code === ANIMATABLE_EXCLUDED,
    '第 2 帧在 64 KiB 之后的双帧 GIF 流式准入也必须判 animatable_excluded',
  );

  await assert.rejects(
    () => decodeProbe(animatedAvif('avis'), { full: true }),
    (err) => err.code === ANIMATABLE_EXCLUDED,
  );
});

test('77 正式下载保留原始 AVIF 字节与 .avif 扩展名（无自动转码）', async (t) => {
  const avifBytes = await makeStaticAvif(1700, 770, 5);
  assert.equal(isImageFileName('144510338 p0 画师甲.avif'), true);

  const f = downloadFixture(t, {
    resolveCard: async () => ({
      artistId: 1,
      artistName: '画师甲',
      sourcePid: '144510338',
      url: 'https://i.pximg.net/img-original/img/2026/01/01/144510338_p0.avif',
    }),
    verifyOriginal: assertOriginalAdmission,
    transfer: async () => ({ bytes: avifBytes }),
  });

  const server = http.createServer(
    createHandler({ routes: createDownloadRoutes({ service: f.service }), staticRoot: null }),
  );
  const port = await listenFree(server);
  servers.push(server);

  f.service.start();
  const res = await fetch(`http://127.0.0.1:${port}/api/download/request`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ workId: 144510338, pageKey: 'p0', tier: 4, angle: 0 }),
  });
  assert.equal(res.status, 200);
  const { task } = await res.json();

  for (let i = 0; i < 300 && f.repo.getTask(task.id).status !== 'completed'; i += 1) {
    await new Promise((r) => setTimeout(r, 15));
  }
  const done = f.repo.getTask(task.id);
  assert.equal(done.status, 'completed');
  assert.equal(done.ext, 'avif');
  assert.equal(path.extname(done.target_rel_path), '.avif');
  assert.deepEqual(fs.readFileSync(path.join(f.libraryRoot, done.target_rel_path)), avifBytes);
});

test('77 真实 HTTP 高清预览 /api/preview/hd：静态 AVIF 与静态 GIF 返回 200；动态 AVIF/动态 GIF/动态 WebP/ugoira 返回 415', async () => {
  const staticAvif = await makeStaticAvif(120, 80);
  const staticGif = gif(1);
  const items = new Map([
    [1, { body: staticAvif, contentType: 'image/avif' }],
    [2, { body: animatedAvif('avis'), contentType: 'image/avif' }],
    [3, { body: gif(3), contentType: 'image/gif' }],
    [4, { body: webp('ANIM'), contentType: 'image/webp' }],
    [5, { body: Buffer.from([0x50, 0x4b, 0x03, 0x04, 0, 0]), contentType: 'application/zip' }],
    [6, { body: staticGif, contentType: 'image/gif' }],
  ]);

  const upstream = http.createServer((req, res) => {
    const id = Number(req.url.slice(1));
    const entry = items.get(id);
    if (!entry) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': entry.contentType });
    res.end(entry.body);
  });
  const upPort = await listenFree(upstream);
  servers.push(upstream);
  const upOrigin = `http://127.0.0.1:${upPort}`;

  const hd = createHdFetcher({
    factsOf: (workId) => ({
      workId,
      pageKey: null,
      relPath: null,
      versions: [{ source: 'Y', sourcePid: String(workId), status: 'ok' }],
    }),
    priority: { pick: () => 'Y' },
    clients: () => ({ fetchPosts: async ({ tags }) => ({ ok: true, works: [{ fileUrl: `${upOrigin}/${tags.slice(3)}` }] }) }),
    session: () => null,
    readBytes: () => { throw new Error('ENOENT'); },
  });
  const api = http.createServer(
    createHandler({ routes: createPreviewRoutes({ cache: createPreviewCache({ fetchPreview: hd.fetchPreview }) }), staticRoot: null }),
  );
  const apiPort = await listenFree(api);
  servers.push(api);
  const base = `http://127.0.0.1:${apiPort}`;

  const okRes = await fetch(`${base}/api/preview/hd/1`);
  assert.equal(okRes.status, 200);
  assert.equal(okRes.headers.get('content-type'), 'image/avif');
  assert.deepEqual(Buffer.from(await okRes.arrayBuffer()), staticAvif);

  const staticGifRes = await fetch(`${base}/api/preview/hd/6`);
  assert.equal(staticGifRes.status, 200);
  assert.equal(staticGifRes.headers.get('content-type'), 'image/gif');

  for (const dynId of [2, 3, 4, 5]) {
    const res = await fetch(`${base}/api/preview/hd/${dynId}`);
    assert.equal(res.status, 415, `workId=${dynId} 动图必须返回 415 animatable_excluded`);
    const body = await res.json();
    assert.equal(body.error, 'animatable_excluded');
  }
});

test('77 真实 HTTP 封面 /api/cover：静态 AVIF 本地保比例缩放生成封面，动态 AVIF 排除', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-77-avif-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const wideAvif = await makeStaticAvif(1600, 800);
  const dynAvif = animatedAvif('avis');

  const cache = createCoverCache({ dataDir: dir });
  const generator = createCoverGenerator({
    cache,
    factsOf: (workId) => ({
      workId,
      artistId: 1,
      pageKey: null,
      relPath: workId === 1 ? 'a/wide.avif' : 'a/dyn.avif',
      versions: [{ source: 'Y', sourcePid: String(workId), status: 'ok' }],
    }),
    priority: { pick: () => 'Y' },
    clients: () => ({}),
    session: () => null,
    readBytes: (relPath) => (relPath === 'a/wide.avif' ? wideAvif : dynAvif),
    maxCoverPx: 800,
  });
  const srv = http.createServer(createHandler({ routes: createCoverRoutes({ generator, viewItemsOf: () => [] }), staticRoot: null }));
  const port = await listenFree(srv);
  servers.push(srv);

  const ok = await fetch(`http://127.0.0.1:${port}/api/cover/1`);
  assert.equal(ok.status, 200);
  const coverBytes = Buffer.from(await ok.arrayBuffer());
  const meta = await sharp(coverBytes).metadata();
  assert.equal(meta.width, 800);
  assert.equal(meta.height, 400, 'AVIF 本地封面缩放保持 2:1 原比例');

  const dyn = await fetch(`http://127.0.0.1:${port}/api/cover/2`);
  assert.equal(dyn.status, 404);
  assert.equal(cache.has(2, null), false, '动态 AVIF 不得入封面缓存');
});

test('77 相似度消费同一权威：静态 AVIF 完成同画师入簇，动态 AVIF/动态 WebP/多帧 GIF 排除', async () => {
  const avifCover = await makeStaticAvif(64, 64, 9);
  const m = await metricsOfPair(avifCover, avifCover);
  assert.ok(m.varianceMin >= 100);

  const db = new DatabaseSync(':memory:');
  migrate(db);
  const cards = [
    { workId: 1, pageKey: null, qualifiedNew: 1 },
    { workId: 2, pageKey: null, qualifiedNew: 0 },
  ];
  const domain = createSimilarityDomain({
    db,
    crawlRepo: {
      countUnsettledTasksForArtist: () => 0,
      countPendingWorksForArtist: () => 0,
      hasUnsettledRescanForArtistRound: () => false,
      latestTaskRoundForArtist: () => null,
      artistOfWork: () => 7,
    },
    waterfallFoundation: {
      repository: { cardsOf: () => cards, admittedPagesOf: () => [] },
      orderProjection: { orderKeys: () => [] },
    },
    identityRepo: { listSelection: () => [7] },
    coverProvider: {
      factsOf: async (pair) => [
        { workId: pair.workId, pageKey: pair.pageKey, cover: avifCover, coverState: 'ready' },
        { workId: pair.peerWorkId, pageKey: pair.peerPageKey, cover: avifCover, coverState: 'ready' },
      ],
      coverOf: () => avifCover,
    },
    publish: () => {},
    clock: () => 1000,
  });
  domain.drive.onEntry();
  for (let i = 0; i < 200 && domain.read.getLatestRound(7)?.status !== 'completed'; i += 1) {
    await new Promise((r) => setTimeout(r, 20));
  }
  const round = domain.read.getLatestRound(7);
  assert.equal(round?.status, 'completed');
  assert.equal(round.clusters.length, 1);

  for (const dyn of [animatedAvif('avis'), webp('ANIM'), gif(3)]) {
    await assert.rejects(
      () => metricsOfPair(avifCover, dyn),
      (err) => err.code === ANIMATABLE_EXCLUDED,
      '动图必须被相似度消费面拒绝，不得参与静态指纹计算',
    );
  }
});
