import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import sharp from 'sharp';
import { createCoverCache } from '../../../src/server/cover/cache.js';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';
import { createCoverRoutes } from '../../../src/server/cover/routes.js';
import { createCoverConnection } from '../../../src/server/cover/similarity-provider.js';
import { createHttpTransfer } from '../../../src/server/download/transfer.js';
import { createHandler } from '../../../src/server/http.js';
import { isAnimatable } from '../../../src/server/image/format.js';
import { createMoebooruClient } from '../../../src/server/platform/adapters/yandere.js';
import { httpGet } from '../../../src/server/platform/http-get.js';
import { listenFree } from '../_listen.js';

function frame(width, background) {
  return sharp({ create: { width, height: width, channels: 3, background } });
}

async function startServer(t, handler) {
  const server = createServer(handler);
  const port = await listenFree(server);
  t.after(() => new Promise((resolve) => {
    server.close(resolve);
    server.closeAllConnections();
  }));
  return `http://127.0.0.1:${port}`;
}

test('1098 Y 封面供货与 GM-067 原件准入回环', async (t) => {
  const [sample, jpeg, webp, red, blue] = await Promise.all([
    frame(32, 'red').jpeg().toBuffer(),
    frame(64, 'blue').jpeg().toBuffer(),
    frame(64, 'green').webp().toBuffer(),
    frame(64, 'red').png().toBuffer(),
    frame(64, 'blue').png().toBuffer(),
  ]);
  const animated = await sharp([red, blue], { join: { animated: true } }).webp({ delay: [100, 100] }).toBuffer();
  const prefixLength = 96;
  assert.ok(animated.length > prefixLength && jpeg.length > prefixLength);
  assert.equal(isAnimatable({ bytes: animated.subarray(0, prefixLength) }), true);
  assert.equal(isAnimatable({ bytes: jpeg.subarray(0, prefixLength) }), false);

  const cases = [
    { name: 'F-02 静态 JPEG 原件已有样图，直接交付样图且不发额外原图请求', original: jpeg, stallAt: jpeg.length - 2, expected: sample, skipOriginal: true },
    { name: 'F-01 完整动态 WebP 原件，拒绝供货', original: animated },
    { name: 'F-01 样图 404，回退静态 JPEG 原件', original: jpeg, noSample: true, expected: jpeg },
    { name: 'F-03 同一动态 WebP 在动画标记后超时，拒绝供货', original: animated, stallAt: prefixLength, animated: true },
    { name: '双静态成功，优先交付样图且不发额外原图请求', original: jpeg, expected: sample, skipOriginal: true },
    { name: '静态 WebP 原件正常供货', original: webp, noSample: true, expected: webp },
    { name: '硬约束：已有可用样图且前缀 12 字节无法判定动静时，不回退全量下载并交付样图', original: animated, stallAt: 12, expected: sample },
  ].map((entry, index) => ({
    ...entry,
    id: 41 + index,
    ext: entry.original === jpeg ? 'jpg' : 'webp',
  }));
  const site = await startServer(t, (req, res) => {
    const url = new URL(req.url, site);
    if (url.pathname === '/post.json') {
      const id = Number(url.searchParams.get('tags').slice(3));
      const { ext } = cases.find((entry) => entry.id === id);
      return res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify([{
        id, file_ext: ext, file_url: `${site}/${id}/original.${ext}`, sample_url: `${site}/${id}/sample.jpg`,
      }]));
    }
    const [, id, file] = url.pathname.split('/');
    const entry = cases.find((variant) => variant.id === Number(id));
    if (file === 'sample.jpg') {
      if (entry.noSample) return res.writeHead(404).end();
      return res.writeHead(200, { 'Content-Type': 'image/jpeg' }).end(sample);
    }
    res.writeHead(200, {
      'Content-Type': entry.ext === 'jpg' ? 'image/jpeg' : 'image/webp',
      'Content-Length': entry.original.length,
    });
    if (entry.stallAt) return res.write(entry.original.subarray(0, entry.stallAt));
    return res.end(entry.original);
  });

  const dataDir = await mkdtemp(join(tmpdir(), 'cover-1098-'));
  t.after(() => rm(dataDir, { recursive: true, force: true }));
  const cache = createCoverCache({ dataDir });
  const client = createMoebooruClient({ origin: site });
  const imageReads = [];
  const published = [];
  let retries = 0;
  const generator = createCoverGenerator({
    factsOf: (workId) => ({ workId, artistId: 1, versions: [{ source: 'Y', sourcePid: String(workId) }] }),
    priority: { pick: () => 'Y' },
    clients: () => client,
    cache,
    fetchRemote: async (url, options) => {
      assert.equal(options.timeoutMs, 20000);
      const response = await httpGet(url, { ...options, timeoutMs: 1000 });
      const file = new URL(url).pathname.split('/').pop();
      imageReads.push([file, response.status, response.errorKind, response.body.length]);
      return response;
    },
    scheduleTimer: () => { retries++; },
    publish: (event) => published.push(event),
  });
  const connection = createCoverConnection();
  connection.connect({ getCover: generator.getCover });
  const routes = createCoverRoutes({ generator, cache, publishedPage: () => true });
  const api = await startServer(t, createHandler({ routes }));

  for (const entry of cases) {
    await t.test(entry.name, async (subtest) => {
      imageReads.length = 0;
      const retriesBefore = retries;
      const response = await fetch(`${api}/api/cover/${entry.id}`);
      const body = Buffer.from(await response.arrayBuffer());
      const expectedReads = [
        ['sample.jpg', entry.noSample ? 404 : 200, null, entry.noSample ? 0 : sample.length],
        ...(entry.skipOriginal ? [] : [
          [`original.${entry.ext}`, 200, entry.stallAt ? 'timeout' : null, entry.stallAt ? 0 : entry.original.length],
        ]),
      ];
      assert.deepEqual(imageReads, expectedReads);
      const similarity = await connection.provider.coverOf({ workId: entry.id });
      const cached = await cache.read(entry.id, null);
      const events = published.filter((event) => event.workId === entry.id);
      subtest.diagnostic(`HTTP=${response.status} cached=${cached !== null} ready=${events.length} similarity=${similarity.coverState} retries=${retries}`);

      assert.equal(response.status, entry.expected ? 200 : 404);
      assert.equal(retries - retriesBefore, entry.unknown ? 1 : 0);
      if (entry.expected) {
        assert.equal(response.headers.get('Content-Type'), entry.expected === webp ? 'image/webp' : 'image/jpeg');
        assert.deepEqual(body, entry.expected);
        assert.deepEqual(cached?.bytes, entry.expected);
        assert.deepEqual(events, [{ workId: entry.id, pageKey: null }]);
        assert.deepEqual(similarity, { coverState: 'available', cover: entry.expected });
      } else {
        assert.deepEqual(JSON.parse(body), { error: 'cover_unavailable' });
        assert.equal(cached, null);
        assert.deepEqual(events, []);
        assert.deepEqual(similarity, { coverState: entry.unknown ? 'pending' : 'unavailable' });
      }
    });
  }

  await t.test('通用下载消费者收到字节进度，原件超时仍拒绝交付', async () => {
    const progress = [];
    const transfer = createHttpTransfer({ timeoutMs: 1000, onProgress: (...args) => progress.push(args) });
    const stalled = cases.find((entry) => entry.animated);
    await assert.rejects(transfer({ id: 1, url: `${site}/${stalled.id}/original.webp` }), /download_http_timeout/);
    assert.deepEqual(progress.at(-1), [1, prefixLength, animated.length]);
  });
});

test('1098 Y static display skips original for .jpg and uses bounded 64 KiB Range for .png without full fallback', async () => {
  const png = await frame(64, 'blue').png().toBuffer();
  const calls = [];
  const generator = createCoverGenerator({
    factsOf: (workId) => ({ workId, artistId: 1, versions: [{ source: 'Y', sourcePid: String(workId) }] }),
    cache: { read: () => null, write() {} },
    priority: { pick: () => 'Y' },
    clients: () => ({
      fetchPosts: async ({ tags }) => ({
        ok: true,
        works: [{
          sampleUrl: 'https://x/sample',
          fileUrl: `https://x/${tags}.${tags === 'id:1' ? 'jpg' : 'png'}`,
        }],
      }),
    }),
    fetchRemote: async (url, { headers }) => {
      if (url.endsWith('/sample')) return { status: 200, headers: {}, body: png };
      calls.push({ url, range: headers?.range ?? null });
      if (!headers?.range) return { status: 200, headers: {}, body: png };
      return { status: 206, headers: {}, body: png.subarray(0, url.endsWith('2.png') ? png.length : 12) };
    },
  });
  for (const workId of [1, 2, 3]) assert.deepEqual((await generator.getCover({ workId })).bytes, png);
  assert.deepEqual(calls, [
    { url: 'https://x/id:2.png', range: 'bytes=0-65535' },
    { url: 'https://x/id:3.png', range: 'bytes=0-65535' },
  ]);
});

test('1098 D static display skips original for .jpg and never falls back to full download on 416 or ambiguous PNG prefix', async () => {
  const png = await frame(64, 'blue').png().toBuffer();
  const calls = [];
  const generator = createCoverGenerator({
    factsOf: (workId) => ({ workId, artistId: 1, versions: [{ source: 'D', sourcePid: String(workId) }] }),
    cache: { read: () => null, write() {} },
    priority: { pick: () => 'D' },
    clients: () => ({
      fetchPosts: async ({ tags }) => ({
        ok: true,
        works: [{
          sampleUrl: 'https://x/sample',
          fileUrl: `https://x/${tags}.${tags === 'id:1' ? 'jpg' : 'png'}`,
        }],
      }),
    }),
    fetchRemote: async (url, { headers }) => {
      if (url.endsWith('/sample')) return { status: 200, headers: {}, body: png };
      calls.push({ url, range: headers?.range ?? null });
      if (url.endsWith('3.png')) return { status: 416, headers: {} };
      return { status: 206, headers: {}, body: png.subarray(0, 12) };
    },
  });
  for (const workId of [1, 2, 3]) assert.deepEqual((await generator.getCover({ workId })).bytes, png);
  assert.deepEqual(calls, [
    { url: 'https://x/id:2.png', range: 'bytes=0-65535' },
    { url: 'https://x/id:3.png', range: 'bytes=0-65535' },
  ]);
});
