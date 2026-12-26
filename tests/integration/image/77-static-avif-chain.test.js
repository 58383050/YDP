// B06 M5 seq 77 (G-CAND-83): 静态 AVIF 全链（嗅探、动图排除、解码探测、尺寸准入、原字节/扩展名保存、高清预览、封面、相似度）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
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
import { createHandler } from '../../../src/server/http.js';
import { createDownloadRoutes } from '../../../src/server/download/routes.js';
import { isImageFileName } from '../../../src/server/library/naming.js';
import { metricsOfPair } from '../../../src/server/similarity/comparator.js';
import { createSimilarityDomain } from '../../../src/server/wiring/similarity.js';
import { migrate } from '../../../src/server/db.js';
import { startServer, startMockHttp } from '../../helpers/server-contract.mjs';
import { downloadFixture } from '../../unit/download/_fixture.js';
import http from 'node:http';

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

test('77 静态 AVIF 解码探测与合法小尺寸准入（缓冲与文件流），动图 AVIF 被拒绝', async (t) => {
  const okAvif = await makeStaticAvif(1700, 770);
  const smallAvif = await makeStaticAvif(1699, 770);

  const probe = await decodeProbe(okAvif, { full: true });
  assert.equal(probe.contentType, 'image/avif');
  assert.equal(probe.width, 1700);
  assert.equal(probe.height, 770);

  await assertOriginalAdmission(okAvif);
  await assertOriginalAdmission(smallAvif);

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
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const { port } = server.address();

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

test('77 真实 HTTP 高清预览 /api/preview/hd：静态 AVIF 与静态 GIF 返回 200；动态 AVIF/动态 GIF/动态 WebP/ugoira 返回 415', async (t) => {
  const staticAvif = await makeStaticAvif(120, 80);
  const probePng = await sharp({ create: { width: 1700, height: 770, channels: 3, background: '#ffffff' } }).png().toBuffer();
  const staticGif = gif(1);
  const items = new Map([
    [1, { body: staticAvif, contentType: 'image/avif' }],
    [2, { body: animatedAvif('avis'), contentType: 'image/avif' }],
    [3, { body: gif(3), contentType: 'image/gif' }],
    [4, { body: webp('ANIM'), contentType: 'image/webp' }],
    [5, { body: Buffer.from([0x50, 0x4b, 0x03, 0x04, 0, 0]), contentType: 'application/zip' }],
    [6, { body: staticGif, contentType: 'image/gif' }],
  ]);

  let origin = '';
  const mock = await startMockHttp(t, (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.searchParams.get('login') === 'invalid') {
      res.writeHead(403).end();
      return;
    }
    if (url.pathname === '/artist.json') {
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify([{ id: 1, name: 'a' }]));
      return;
    }
    if (url.pathname === '/tag.json') {
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify([{ id: 1, name: 'tag' }]));
      return;
    }
    if (url.pathname === '/post.json') {
      const tags = url.searchParams.get('tags') ?? '';
      const id = Number(tags.replace(/^id:/, ''));
      if (id >= 1 && id <= 6) {
        res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify([{
          id, md5: `m${id}`, width: 120, height: 80, tags: 'a',
          file_url: `${origin}/img/${id}`,
        }]));
      } else {
        res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify([{
          id: 9, md5: 'verify9', width: 1700, height: 770, tags: 'a',
          file_url: `${origin}/verify.png`,
        }]));
      }
      return;
    }
    if (url.pathname === '/verify.png') {
      res.writeHead(200, { 'content-type': 'image/png' }).end(probePng);
      return;
    }
    if (url.pathname.startsWith('/img/')) {
      const entry = items.get(Number(url.pathname.slice(5)));
      if (!entry) return res.writeHead(404).end();
      res.writeHead(200, { 'content-type': entry.contentType }).end(entry.body);
      return;
    }
    res.writeHead(404).end();
  });
  origin = mock.baseUrl;

  const srv = await startServer(t, { prefix: 'r275-avif-hd-' });
  const reg = await srv.request('POST', '/api/sources/instances', { source: 'Z', origin });
  assert.equal(reg.status, 200);
  assert.equal(reg.body.passed, true);

  const db = srv.openDb();
  const artistId = Number(db.prepare("INSERT INTO artist (source_names, status) VALUES ('{}', 'confirmed')").run().lastInsertRowid);
  const nameId = Number(db.prepare("INSERT INTO artist_name (artist_id, name, kind, source, is_falsified) VALUES (?, 'a', 'current', 'z', 0)").run(artistId).lastInsertRowid);
  db.prepare('UPDATE artist SET source_names = ? WHERE id = ?').run(JSON.stringify({ z: nameId }), artistId);
  const roundId = Number(db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at, ended_at) VALUES ('b-77-hd', 'incremental', 'closed', 1, 2)").run().lastInsertRowid);
  const workIds = new Map();
  for (const id of [1, 2, 3, 4, 5, 6]) {
    const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (1)').run().lastInsertRowid);
    db.prepare("INSERT INTO work_source (work_id, source, source_pid, status) VALUES (?, 'Z', ?, 'available')").run(workId, String(id));
    db.prepare('INSERT INTO work_version (work_id, source, source_pid, page_key, created_at) VALUES (?, ?, ?, NULL, 1)').run(workId, 'Z', String(id));
    db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, settlement, released_at) VALUES (?, 'Z', ?, ?, 'released', 1, 'settled', 2)").run(roundId, workId, artistId);
    workIds.set(id, workId);
  }
  db.close();

  const okRes = await srv.request('GET', `/api/preview/hd/${workIds.get(1)}`);
  assert.equal(okRes.status, 200);
  assert.equal(okRes.headers.get('content-type'), 'image/avif');
  assert.deepEqual(okRes.buffer, staticAvif);

  const staticGifRes = await srv.request('GET', `/api/preview/hd/${workIds.get(6)}`);
  assert.equal(staticGifRes.status, 200);
  assert.equal(staticGifRes.headers.get('content-type'), 'image/gif');

  for (const dynId of [2, 3, 4, 5]) {
    const res = await srv.request('GET', `/api/preview/hd/${workIds.get(dynId)}`);
    assert.equal(res.status, 415, `workId=${dynId} 动图必须返回 415 animatable_excluded`);
    assert.equal(res.body.error, 'animatable_excluded');
  }
});

test('77 真实 HTTP 封面 /api/cover：静态 AVIF 本地保比例缩放生成封面，动态 AVIF 排除', async (t) => {
  const wideAvif = await makeStaticAvif(1600, 800);
  const dynAvif = animatedAvif('avis');
  const srv = await startServer(t, { prefix: 'r275-avif-cover-' });
  const artistDir = path.join(srv.libraryRoot, 'a');
  fs.mkdirSync(artistDir, { recursive: true });
  fs.writeFileSync(path.join(artistDir, 'wide.avif'), wideAvif);
  fs.writeFileSync(path.join(artistDir, 'dyn.avif'), dynAvif);

  const db = srv.openDb();
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, 'a', 'current', 'manual')").run(artistId);
  db.prepare("INSERT INTO artist_folder (artist_id, rel_path) VALUES (?, 'a')").run(artistId);
  const roundId = Number(db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at, ended_at) VALUES ('b-77-cov', 'incremental', 'closed', 1, 2)").run().lastInsertRowid);
  const seedLocal = (pid, relPath) => {
    const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (1)').run().lastInsertRowid);
    db.prepare("INSERT INTO work_source (work_id, source, source_pid, status) VALUES (?, 'Y', ?, 'available')").run(workId, String(pid));
    const versionId = Number(db.prepare("INSERT INTO work_version (work_id, source, source_pid, page_key, created_at) VALUES (?, 'Y', ?, NULL, 1)").run(workId, String(pid)).lastInsertRowid);
    db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, settlement, released_at) VALUES (?, 'Y', ?, ?, 'released', 1, 'settled', 2)").run(roundId, workId, artistId);
    db.prepare('INSERT INTO local_file (artist_id, rel_path, present, owned, version_id) VALUES (?, ?, 1, 1, ?)').run(artistId, relPath, versionId);
    return workId;
  };
  const wideWorkId = seedLocal(7701, 'a/wide.avif');
  const dynWorkId = seedLocal(7702, 'a/dyn.avif');
  db.close();

  const ok = await srv.request('GET', `/api/cover/${wideWorkId}`);
  assert.equal(ok.status, 200);
  const meta = await sharp(ok.buffer).metadata();
  assert.equal(meta.width, 800);
  assert.equal(meta.height, 400, 'AVIF 本地封面缩放保持 2:1 原比例');

  const dyn = await srv.request('GET', `/api/cover/${dynWorkId}`);
  assert.equal(dyn.status, 404);
  assert.equal(fs.existsSync(path.join(srv.dataDir, 'cover', `${dynWorkId}_single.bin`)), false, '动态 AVIF 不得入封面缓存');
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
