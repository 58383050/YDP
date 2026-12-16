// B06 M3 seq 748 (GM-306): 同身份在途 GET 共享同一 promise；404 后不轮询；收到 COVER_READY 单次重取原位替换。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { createCoverCache } from '../../../src/server/cover/cache.js';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';
import { COVER_READY } from '../../../src/server/artist-panel/stream.js';
import { createStreamHandlers } from '../../../src/web/shell/stream-wiring.js';
import { publishCoverEvent, onCoverChanged } from '../../../src/web/shell/cover-events.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('748 同身份并发 GET 共享同一生成 promise，避免重复生成', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-748-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const png = await sharp({
    create: { width: 30, height: 30, channels: 3, background: { r: 0, g: 128, b: 255 } },
  }).png().toBuffer();

  let fetchCount = 0;
  let release;
  const cache = createCoverCache({ dataDir: dir });
  const generator = createCoverGenerator({
    cache,
    factsOf: () => ({
      workId: 42,
      artistId: 1,
      pageKey: 'p0',
      relPath: null,
      versions: [{ source: 'Y', sourcePid: '42', page_key: null, content_key: null, status: 'ok' }],
    }),
    priority: { pick: () => 'Y' },
    clients: () => ({
      fetchPosts: async () => ({ ok: true, works: [{ fileUrl: 'http://127.0.0.1/42.png' }] }),
    }),
    session: () => null,
    readBytes: () => { throw new Error('ENOENT'); },
    fetchRemote: () => {
      fetchCount += 1;
      return new Promise((resolve) => {
        release = () => resolve({ ok: true, status: 200, errorKind: null, headers: { contentType: 'image/png' }, body: png });
      });
    },
  });

  const p1 = generator.getCover({ workId: 42, pageKey: 'p0' });
  const p2 = generator.getCover({ workId: 42, pageKey: 'p0' });
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(fetchCount, 1, '并发 GET 必须共享同一在途 promise');
  release();
  const [r1, r2] = await Promise.all([p1, p2]);
  assert.equal(r1.ok, true);
  assert.equal(r2.ok, true);
  assert.equal(fetchCount, 1);
});

test('748 COVER_READY SSE 经 stream-wiring → cover-events 触发匹配卡单次重取，无定时器轮询', () => {
  assert.equal(COVER_READY, 'cover-ready');
  const received = [];
  const off = onCoverChanged((detail) => received.push(detail));
  const handlers = createStreamHandlers({
    session: { handleWaterfallEvent: () => {}, flush: () => {} },
    refresh: () => {},
    bumpReviewRevision: () => {},
    bumpCrawlRevision: () => {},
    bumpNotificationsRevision() {},
    onDownload: () => {},
    onCover: publishCoverEvent,
  });
  handlers[COVER_READY]({ data: '{"workId":42,"pageKey":"p0"}' });
  off();
  assert.deepEqual(received, [{ kind: 'ready', workId: 42, pageKey: 'p0' }]);

  const cardVue = fs.readFileSync(path.join(ROOT, 'src/web/waterfall/WaterfallCard.vue'), 'utf8');
  assert.match(cardVue, /onCoverChanged/);
  assert.doesNotMatch(cardVue, /setInterval|setTimeout/, 'WaterfallCard 不得存在轮询定时器');
});

test('748 F06 SSE 重连 open 派发 reconnect 通知已挂载占位卡单次补取', async (t) => {
  const realFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = realFetch; });

  const cardSrc = fs.readFileSync(path.join(ROOT, 'src/web/waterfall/WaterfallCard.vue'), 'utf8')
    .match(/<script>([\s\S]*?)<\/script>/)[1]
    .replace(/^import .*$/gm, '')
    .replace('export default', 'return');
  const { bindCover, fetchCoverBlob } = await import('../../../src/web/waterfall/cover-api.js');
  const cardView = Function('CardActions', 'openSourceWork', 'sourceIdDisplay', 'statusBadge', 'fetchCoverBlob', 'onCoverChanged', 'bindCover', cardSrc)(
    {}, () => {}, () => '', () => null, fetchCoverBlob, onCoverChanged, bindCover,
  );

  let ready = false;
  const requests = [];
  globalThis.fetch = async (url) => {
    requests.push(url);
    return ready
      ? new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { 'Content-Type': 'image/png' } })
      : new Response('', { status: 404 });
  };
  const realCreateObjectURL = URL.createObjectURL;
  const realRevokeObjectURL = URL.revokeObjectURL;
  URL.createObjectURL = () => 'blob:recovered';
  URL.revokeObjectURL = () => {};
  t.after(() => {
    URL.createObjectURL = realCreateObjectURL;
    URL.revokeObjectURL = realRevokeObjectURL;
  });

  const card = { ...cardView.data(), card: { workId: 42, artistId: 1, pageKey: null }, _isDestroyed: false };
  for (const [k, f] of Object.entries(cardView.methods)) card[k] = f.bind(card);

  cardView.mounted.call(card);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(card.coverUrl, null);
  assert.equal(requests.length, 1);

  ready = true;
  const handlers = createStreamHandlers({
    session: { handleWaterfallEvent: () => {}, flush: () => {} },
    refresh: () => {},
    bumpReviewRevision: () => {},
    bumpCrawlRevision: () => {},
    bumpNotificationsRevision() {},
    onDownload: () => {},
    onCover: publishCoverEvent,
  });
  handlers.open();
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(card.coverUrl, 'blob:recovered');
  assert.deepEqual(requests, ['/api/cover/42', '/api/cover/42'], 'SSE 重连后占位卡仅单次补取恢复');
  cardView.beforeDestroy.call(card);
});

test('748 F06 在途 GET 尚未结束时收到重连或 COVER_READY，旧请求落占位后自动补取一次', async (t) => {
  const realFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = realFetch; });

  const cardSrc = fs.readFileSync(path.join(ROOT, 'src/web/waterfall/WaterfallCard.vue'), 'utf8')
    .match(/<script>([\s\S]*?)<\/script>/)[1]
    .replace(/^import .*$/gm, '')
    .replace('export default', 'return');
  const { bindCover, fetchCoverBlob } = await import('../../../src/web/waterfall/cover-api.js');
  const cardView = Function('CardActions', 'openSourceWork', 'sourceIdDisplay', 'statusBadge', 'fetchCoverBlob', 'onCoverChanged', 'bindCover', cardSrc)(
    {}, () => {}, () => '', () => null, fetchCoverBlob, onCoverChanged, bindCover,
  );

  let endFirst;
  let fetches = 0;
  const firstPending = new Promise((r) => { endFirst = r; });
  globalThis.fetch = async () => {
    fetches += 1;
    if (fetches === 1) return firstPending;
    return new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { 'Content-Type': 'image/png' } });
  };
  const realCreateObjectURL = URL.createObjectURL;
  const realRevokeObjectURL = URL.revokeObjectURL;
  URL.createObjectURL = () => 'blob:inflight-recovered';
  URL.revokeObjectURL = () => {};
  t.after(() => {
    URL.createObjectURL = realCreateObjectURL;
    URL.revokeObjectURL = realRevokeObjectURL;
  });

  const card = { ...cardView.data(), card: { workId: 42, artistId: 1, pageKey: null }, _isDestroyed: false };
  for (const [k, f] of Object.entries(cardView.methods)) card[k] = f.bind(card);

  cardView.mounted.call(card);
  assert.equal(card.coverLoading, true);

  const handlers = createStreamHandlers({
    session: { handleWaterfallEvent: () => {}, flush: () => {} },
    refresh: () => {},
    bumpReviewRevision: () => {},
    bumpCrawlRevision: () => {},
    bumpNotificationsRevision() {},
    onDownload: () => {},
    onCover: publishCoverEvent,
  });
  handlers.open();
  endFirst(new Response('', { status: 404 }));
  await new Promise((resolve) => {
    const check = () => (!card.coverLoading ? resolve() : setTimeout(check, 5));
    check();
  });

  assert.equal(fetches, 2);
  assert.equal(card.coverUrl, 'blob:inflight-recovered');
  cardView.beforeDestroy.call(card);
});
