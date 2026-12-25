// B06 M3 seq 748 (GM-306): 同身份并发 GET 共享生成结果/ETag 缓存；404 后不轮询；收到 cover-ready 单次重取原位替换。
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { createSharedServer, REPO_ROOT } from '../../helpers/server-contract.mjs';
import { createStreamHandlers } from '../../../src/web/shell/stream-wiring.js';
import { publishCoverEvent, onCoverChanged } from '../../../src/web/shell/cover-events.js';

const getServer = createSharedServer(before, after, { prefix: 'r275-748-' });

test('748 同身份并发 GET /api/cover/:workId 返回一致图片与 ETag 并支持 304 复用', async () => {
  const srv = getServer();
  const artistDir = path.join(srv.libraryRoot, 'artist42');
  fs.mkdirSync(artistDir, { recursive: true });
  const png = await sharp({
    create: { width: 30, height: 30, channels: 3, background: { r: 0, g: 128, b: 255 } },
  }).png().toBuffer();
  fs.writeFileSync(path.join(artistDir, '42.png'), png);

  const db = srv.openDb();
  try {
    db.prepare("INSERT INTO artist (id, source_names, status) VALUES (1, '{\"Y\":\"artist42\"}', 'confirmed')").run();
    db.prepare("INSERT INTO artist_folder (artist_id, rel_path) VALUES (1, 'artist42')").run();
    const roundInfo = db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at, ended_at) VALUES ('b-748', 'incremental', 'closed', 1000, 1001)").run();
    const roundId = Number(roundInfo.lastInsertRowid);
    db.prepare('INSERT INTO work (id, created_at) VALUES (42, 1000)').run();
    db.prepare("INSERT INTO work_source (work_id, source, source_pid, status) VALUES (42, 'Y', '42', 'available')").run();
    db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, settlement, released_at) VALUES (?, 'Y', 42, 1, 'released', 1000, 'settled', 1001)").run(roundId);
    const vInfo = db.prepare("INSERT INTO work_version (work_id, source, source_pid, page_key, created_at) VALUES (42, 'Y', '42', 'p0', 1000)").run();
    db.prepare("INSERT INTO local_file (artist_id, rel_path, present, owned, version_id) VALUES (1, 'artist42/42.png', 1, 1, ?)").run(Number(vInfo.lastInsertRowid));
  } finally {
    db.close();
  }

  const [r1, r2] = await Promise.all([
    srv.request('GET', '/api/cover/42?pageKey=p0'),
    srv.request('GET', '/api/cover/42?pageKey=p0'),
  ]);
  assert.equal(r1.status, 200);
  assert.equal(r2.status, 200);
  assert.ok(r1.buffer.equals(r2.buffer), '并发 GET 应返回同一封面字节');
  const etag = r1.headers.get('etag');
  assert.equal(etag, r2.headers.get('etag'), '并发 GET 应共享同一版本 ETag');

  if (etag) {
    const cached = await srv.request('GET', '/api/cover/42?pageKey=p0', undefined, { 'If-None-Match': etag });
    assert.equal(cached.status, 304);
  }
});

test('748 cover-ready SSE 经 stream-wiring → cover-events 触发匹配卡单次重取，无定时器轮询', () => {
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
  handlers['cover-ready']({ data: '{"workId":42,"pageKey":"p0"}' });
  off();
  assert.deepEqual(received, [{ kind: 'ready', workId: 42, pageKey: 'p0' }]);

  const cardVue = fs.readFileSync(path.join(REPO_ROOT, 'src/web/waterfall/WaterfallCard.vue'), 'utf8');
  assert.match(cardVue, /onCoverChanged/);
  assert.doesNotMatch(cardVue, /setInterval|setTimeout/, 'WaterfallCard 不得存在轮询定时器');
});

test('748 F06 SSE 重连 open 派发 reconnect 通知已挂载占位卡单次补取', async (t) => {
  const realFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = realFetch; });

  const cardSrc = fs.readFileSync(path.join(REPO_ROOT, 'src/web/waterfall/WaterfallCard.vue'), 'utf8')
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

test('748 F06 在途 GET 尚未结束时收到重连或 cover-ready，旧请求落占位后自动补取一次', async (t) => {
  const realFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = realFetch; });

  const cardSrc = fs.readFileSync(path.join(REPO_ROOT, 'src/web/waterfall/WaterfallCard.vue'), 'utf8')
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
