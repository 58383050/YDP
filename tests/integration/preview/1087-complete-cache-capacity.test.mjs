// seq 100/101/1086–1088（F-06）：完整缓存只收可完整解码的字节；文件缓存与内存缓存
// 共用同一容量上限，过期旧条目不得在磁盘上继续占容量；动画排除原因必须到达路由边界。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { createPreviewCache } from '../../../src/server/preview/cache.js';
import { createFilePreviewStore } from '../../../src/server/preview/cache-store.js';
import { createHdFetcher } from '../../../src/server/preview/hd.js';
import { createPreviewRoutes } from '../../../src/server/preview/routes.js';
import { listenFree } from '../_listen.js';

function memoryStore() {
  const entries = new Map();
  return {
    read: (key) => entries.get(key) ?? null,
    write: (key, entry) => entries.set(key, { ...entry }),
    remove: (key) => entries.delete(key),
  };
}

function pixivHd(origin) {
  return createHdFetcher({
    factsOf: () => ({
      workId: 1,
      pageKey: 'p0',
      relPath: null,
      versions: [{ source: 'P', sourcePid: '1', status: 'ok' }],
    }),
    priority: { pick: () => 'P' },
    clients: () => ({
      fetchIllustPages: async () => ({ ok: true, pages: [{ originUrl: `${origin}/img` }] }),
    }),
    session: () => ({ cookies: 'session-cookie', accountUid: 'u1' }),
    readBytes: () => Buffer.alloc(0),
  });
}

test('1087 只有 PNG 签名、不能完整解码的字节不得进入完整缓存', async (t) => {
  let requests = 0;
  const server = http.createServer((req, res) => {
    requests += 1;
    res.writeHead(200, { 'Content-Type': 'image/png' })
      .end(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  });
  const port = await listenFree(server);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const hd = pixivHd(`http://127.0.0.1:${port}`);
  const cache = createPreviewCache({
    fetchPreview: hd.fetchPreview,
    fetchPrefetch: hd.fetchPrefetch,
    store: memoryStore(),
  });
  const args = { workId: 1, pageKey: 'p0', scope: 'P:u1' };
  const first = await cache.get(args);
  assert.equal(first.ok, false);
  assert.equal(first.outcome, 'invalid_image_bytes');
  const second = await cache.get(args);
  assert.equal(second.ok, false);
  assert.equal(requests, 2, '未完整解码的字节不得命中缓存');
});

test('1087 文件缓存与内存缓存共用容量上限，过期旧条目不得继续占盘', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-preview-store-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }));
  const png = await sharp({
    create: { width: 1, height: 1, channels: 3, background: { r: 255, g: 255, b: 255 } },
  }).png().toBuffer();
  const clock = { t: 0 };
  const make = () => createPreviewCache({
    fetchPreview: async () => ({ ok: true, body: png, contentType: 'image/png' }),
    store: createFilePreviewStore({ dir }),
    maxEntries: 1,
    maxBytes: png.length,
    now: () => clock.t,
  });

  const first = make();
  await first.get({ workId: 1, pageKey: 'p0', scope: 'P:u1' });
  first.clear();

  clock.t = 25 * 3600 * 1000;
  const second = make();
  await second.get({ workId: 2, pageKey: 'p0', scope: 'P:u1' });

  const bins = fs.readdirSync(dir).filter((name) => name.endsWith('.bin'));
  assert.equal(bins.length, 1, '容量上限为 1 条，旧过期条目必须被清理');
  const total = bins.reduce((sum, name) => sum + fs.statSync(path.join(dir, name)).size, 0);
  assert.ok(total <= png.length, `磁盘总量 ${total} 不得超过配置 ${png.length}`);
});

test('1087 动画排除原因穿过详情通道到达路由边界（415）', async () => {
  const hd = createHdFetcher({
    factsOf: () => ({
      workId: 1,
      pageKey: 'p0',
      relPath: null,
      versions: [{ source: 'P', sourcePid: '1', status: 'ok' }],
    }),
    priority: { pick: () => 'P' },
    clients: () => ({ fetchIllustPages: async () => ({ ok: true, pages: [{ originUrl: 'https://example.test/1.zip' }] }) }),
    session: () => ({ cookies: 'session-cookie', accountUid: 'u1' }),
    readBytes: () => Buffer.alloc(0),
    detailChannel: {
      run: async () => ({
        ok: false,
        outcome: 'error',
        result: { ok: false, reason: 'animatable_excluded', retryable: false },
      }),
    },
  });
  const result = await hd.fetchPreview({ workId: 1, pageKey: 'p0', scope: 'P:u1' });
  assert.equal(result.reason, 'animatable_excluded');

  const routes = createPreviewRoutes({
    cache: { get: async () => result, prefetch() {} },
    detail: null,
  });
  const route = routes.find((entry) => entry.path === '/api/preview/hd/:workId');
  await assert.rejects(
    route.handler({ params: { workId: '1' }, query: new URLSearchParams(''), res: {} }),
    (error) => error.status === 415,
  );
});
