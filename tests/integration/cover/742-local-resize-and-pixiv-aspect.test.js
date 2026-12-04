// B06 M3 seq 742 (GM-147) + 用户 2026-11-26 硬要求：
// 1. P 站 fetchIllustPages 暴露原比例 coverUrl（优先 urls.small，回退 regular→original，禁用 thumb_mini/square1200/custom-thumb）；
// 2. 本地完整原图缩放重生普通封面保持原图宽高比（fit: 'inside', withoutEnlargement: true，禁止裁方）；
// 3. 无本地可用原图时才经 httpGet 远端获取。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { createPixivClient } from '../../../src/server/platform/adapters/pixiv.js';
import { createCoverCache } from '../../../src/server/cover/cache.js';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';
import { fakePixiv } from '../platform/_fixture.js';
import { listenFree } from '../_listen.js';

test('P 站 fetchIllustPages 暴露原比例 coverUrl，绝不采用 square1200/thumb_mini/custom-thumb', async (t) => {
  const fake = await fakePixiv(t);
  fake.state.illustPages = {
    25077946: [
      {
        urls: {
          thumb_mini: 'https://i.pximg.net/c/128x128/custom-thumb/img/2026/01/01/1_p0_custom-thumb.jpg',
          small: 'https://i.pximg.net/c/540x540_70/img-master/img/2026/01/01/1_p0_master1200.jpg',
          regular: 'https://i.pximg.net/img-master/img/2026/01/01/1_p0_master1200.jpg',
          original: 'https://i.pximg.net/img-original/img/2026/01/01/1_p0.jpg',
        },
        width: 1200,
        height: 1800,
      },
      {
        urls: {
          thumb_mini: 'https://i.pximg.net/c/250x250_80_a2/img-master/img/2026/01/01/1_p1_square1200.jpg',
          small: 'https://i.pximg.net/c/250x250_80_a2/img-master/img/2026/01/01/1_p1_square1200.jpg',
          regular: 'https://i.pximg.net/img-master/img/2026/01/01/1_p1_master1200.jpg',
          original: 'https://i.pximg.net/img-original/img/2026/01/01/1_p1.png',
        },
        width: 1800,
        height: 900,
      },
    ],
  };
  const client = createPixivClient({ origin: fake.origin });
  const res = await client.fetchIllustPages('25077946', { cookies: 'PHPSESSID=777_sid-ok-1' });
  assert.equal(res.ok, true);
  assert.equal(res.pages[0].coverUrl, 'https://i.pximg.net/c/540x540_70/img-master/img/2026/01/01/1_p0_master1200.jpg');
  assert.equal(res.pages[1].coverUrl, 'https://i.pximg.net/img-master/img/2026/01/01/1_p1_master1200.jpg');
  for (const page of res.pages) {
    assert.doesNotMatch(page.coverUrl, /thumb_mini|square1200|custom-thumb/i);
  }
});

test('742 本地完整原图优先保比例缩放重生（2:1 与 1:2 不裁方、不放大、零出网）', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-742-local-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const widePng = await sharp({
    create: { width: 1600, height: 800, channels: 3, background: { r: 40, g: 120, b: 200 } },
  }).png().toBuffer();
  const smallPortraitPng = await sharp({
    create: { width: 200, height: 400, channels: 3, background: { r: 200, g: 80, b: 90 } },
  }).png().toBuffer();

  let remoteCalls = 0;
  const cache = createCoverCache({ dataDir: dir });
  const generator = createCoverGenerator({
    cache,
    factsOf: (workId) => ({
      workId,
      artistId: 1,
      pageKey: null,
      relPath: workId === 1 ? 'a/wide.png' : 'a/small.png',
      versions: [{ source: 'P', sourcePid: String(workId), page_key: 'p0', content_key: null, status: 'ok' }],
    }),
    priority: { pick: () => 'P' },
    clients: () => ({
      fetchIllustPages: async () => { remoteCalls += 1; return { ok: false, outcome: 'http_500' }; },
    }),
    session: () => ({ cookies: 'ok' }),
    readBytes: (relPath) => (relPath === 'a/wide.png' ? widePng : smallPortraitPng),
    maxCoverPx: 800,
  });

  const wideRes = await generator.getCover({ workId: 1, pageKey: null });
  assert.equal(wideRes.ok, true);
  const wideMeta = await sharp(wideRes.bytes).metadata();
  assert.equal(wideMeta.width, 800);
  assert.equal(wideMeta.height, 400, '2:1 原比例缩放后仍为 2:1，不得裁成 1:1');

  const smallRes = await generator.getCover({ workId: 2, pageKey: null });
  assert.equal(smallRes.ok, true);
  const smallMeta = await sharp(smallRes.bytes).metadata();
  assert.equal(smallMeta.width, 200, 'withoutEnlargement: 小图不得放大');
  assert.equal(smallMeta.height, 400);
  assert.equal(remoteCalls, 0, '本地完整原图命中时不得发远端请求');
});

test('742 无本地原图时经 httpGet 从远端获取（P 站走原比例 coverUrl）', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-742-remote-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const tallJpg = await sharp({
    create: { width: 360, height: 540, channels: 3, background: { r: 20, g: 180, b: 90 } },
  }).jpeg().toBuffer();

  const hits = [];
  const srv = http.createServer((req, res) => {
    hits.push(req.url);
    res.writeHead(200, { 'Content-Type': 'image/jpeg' });
    res.end(tallJpg);
  });
  const port = await listenFree(srv);
  t.after(() => new Promise((r) => srv.close(r)));
  const origin = `http://127.0.0.1:${port}`;

  const cache = createCoverCache({ dataDir: dir });
  const events = [];
  const generator = createCoverGenerator({
    cache,
    factsOf: () => ({
      workId: 9,
      artistId: 7,
      pageKey: 'p0',
      relPath: null,
      versions: [{ source: 'P', sourcePid: '909', page_key: 'p0', content_key: null, status: 'ok' }],
    }),
    priority: { pick: () => 'P' },
    clients: () => ({
      origin,
      fetchIllustPages: async () => ({
        ok: true,
        pages: [{
          originUrl: `${origin}/img-original/909_p0.jpg`,
          coverUrl: `${origin}/c/540x540_70/img-master/909_p0_master1200.jpg`,
          width: 1200,
          height: 1800,
        }],
      }),
    }),
    session: () => ({ cookies: 'ok' }),
    readBytes: () => { throw new Error('ENOENT'); },
    publish: (e) => events.push(e),
  });

  const res = await generator.getCover({ workId: 9, pageKey: 'p0' });
  assert.equal(res.ok, true);
  assert.deepEqual(hits, ['/c/540x540_70/img-master/909_p0_master1200.jpg']);
  const meta = await sharp(res.bytes).metadata();
  assert.equal(meta.width, 360);
  assert.equal(meta.height, 540);
  assert.deepEqual(events, [{ workId: 9, pageKey: 'p0' }]);
});

test('742 F05 P 站页面仅含禁用 1:1 裁切地址时 coverUrl=null，生成器绝不回退 originUrl', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-742-f05-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const fake = await fakePixiv(t);
  const square = `${fake.origin}/img-master/img/2026/01/01/99_p0_square1200.jpg`;
  fake.state.illustPages = {
    99: [{ urls: { small: square, original: square }, width: 1200, height: 600 }],
  };
  const client = createPixivClient({ origin: fake.origin });
  let remoteImageCalls = 0;
  const cache = createCoverCache({ dataDir: dir });
  const generator = createCoverGenerator({
    cache,
    factsOf: () => ({
      workId: 99,
      artistId: 7,
      pageKey: 'p0',
      relPath: null,
      versions: [{ source: 'P', sourcePid: '99', page_key: 'p0', content_key: null, status: 'ok' }],
    }),
    priority: { pick: () => 'P' },
    clients: () => client,
    session: () => ({ cookies: 'PHPSESSID=777_sid-ok-1', accountUid: 'u1' }),
    readBytes: () => { throw new Error('ENOENT'); },
    fetchRemote: async () => {
      remoteImageCalls += 1;
      return { ok: false, status: 500, errorKind: 'http_5xx', headers: {}, body: '' };
    },
  });

  const res = await generator.getCover({ workId: 99, pageKey: 'p0' });
  assert.equal(res.ok, false);
  assert.equal(remoteImageCalls, 0, '禁用 1:1 地址不得绕过 coverUrl 从 originUrl 取图');
});
