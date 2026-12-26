// B05 M5 集成（R2-B03）：真实服务进程 HTTP 相似读面与单一 SSE 事件契约。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { createSharedServer, startMockHttp } from '../../helpers/server-contract.mjs';
import { before, after } from 'node:test';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';

async function noisePng(seed) {
  const raw = Buffer.alloc(48 * 48 * 3);
  for (let i = 0; i < raw.length; i += 1) raw[i] = (seed * 43 + i * 67) % 251;
  return sharp(raw, { raw: { width: 48, height: 48, channels: 3 } }).png().toBuffer();
}

async function waitFor(check, { timeout = 8000 } = {}) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if (await check()) return true;
    await new Promise((resolve) => setTimeout(resolve, 40));
  }
  return false;
}

const getApp = createSharedServer(before, after, { prefix: 'r275-689-sse-' });

test('689 真实服务返回相似读面，SSE 只发 waterfall-changed 详情，瀑布流带簇身份', async (t) => {
  const app = getApp();
  const cover = await noisePng(7);
  const verifyPng = await sharp({
    create: { width: 1700, height: 770, channels: 3, background: { r: 255, g: 255, b: 255 } },
  }).png().toBuffer();
  const mock = await startMockHttp(t, (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname === '/cover/same.png') {
      res.writeHead(200, { 'content-type': 'image/png', 'content-length': cover.length }).end(cover);
      return;
    }
    if (url.pathname === '/data/verify.png') {
      res.writeHead(200, { 'content-type': 'image/png', 'content-length': verifyPng.length }).end(verifyPng);
      return;
    }
    if (url.pathname === '/post.json') {
      if (url.searchParams.get('login') === 'invalid') {
        res.writeHead(403).end('[]');
        return;
      }
      const id = (url.searchParams.get('tags') ?? '').replace('id:', '') || '1';
      const isLookup = Boolean(url.searchParams.get('tags'));
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify([{
        id: Number(id),
        md5: isLookup ? `md5-${id}` : 'md5-verify',
        preview_url: isLookup ? `${mock.baseUrl}/cover/same.png` : `${mock.baseUrl}/data/verify.png`,
        sample_url: isLookup ? `${mock.baseUrl}/cover/same.png` : `${mock.baseUrl}/data/verify.png`,
        file_url: isLookup ? `${mock.baseUrl}/cover/same.png` : `${mock.baseUrl}/data/verify.png`,
        file_size: isLookup ? cover.length : verifyPng.length,
        width: isLookup ? 48 : 1700,
        height: isLookup ? 48 : 770,
        tags: 'ArtistA',
      }]));
      return;
    }
    if (url.pathname === '/tag.json' || url.pathname === '/artist.json') {
      res.writeHead(200, { 'content-type': 'application/json' }).end('[]');
      return;
    }
    res.writeHead(404).end();
  });
  const reg = await app.request('POST', '/api/sources/instances', { source: 'Z', origin: mock.baseUrl });
  assert.equal(reg.body.passed, true);

  const db = app.openDb();
  const now = Date.now();
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare('INSERT INTO artist_selection (artist_id) VALUES (?)').run(artistId);
  const roundId = Number(db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at, ended_at) VALUES ('b689', 'incremental', 'closed', ?, ?)").run(now, now + 1).lastInsertRowid);
  const workIds = [];
  for (const [pid, postedAt] of [['1', 100], ['2', 200]]) {
    const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(now).lastInsertRowid);
    db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (?, 'Z', ?, 'available', ?)").run(workId, pid, postedAt);
    db.prepare("INSERT INTO work_version (work_id, source, source_pid, page_key, created_at) VALUES (?, 'Z', ?, NULL, ?)").run(workId, pid, now);
    db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, settlement, released_at) VALUES (?, 'Z', ?, ?, 'released', ?, 'settled', ?)").run(roundId, workId, artistId, now, now);
    workIds.push(workId);
  }
  db.close();

  const sse = await app.openSse();
  // 进页驱动是唯一生产入口（GET /api/waterfall）
  const initialView = await app.request('GET', '/api/waterfall');
  assert.equal(initialView.status, 200);

  const completed = await waitFor(async () => {
    const res = await app.request('GET', `/api/waterfall/similarity/round?artistId=${artistId}`);
    return res.status === 200 && res.body?.status === 'completed';
  });
  assert.ok(completed, `进页驱动必须把轮推进到完成，收到 SSE=${JSON.stringify(sse.events.slice(-5))}`);

  const startedEvt = await sse.waitEvent((e) => e.event === 'waterfall-changed' && e.data?.kind === 'similarity-started', 3000);
  const completeEvt = await sse.waitEvent((e) => e.event === 'waterfall-changed' && e.data?.kind === 'similarity-complete' && e.data?.artistId === artistId, 3000);
  assert.ok(startedEvt);
  assert.ok(completeEvt);
  assert.equal(sse.events.some((e) => e.event === 'crawl-changed' && e.data === 'waterfall-changed'), false);

  const latestFact = (await app.request('GET', `/api/waterfall/similarity/round?artistId=${artistId}`)).body;
  assert.equal(latestFact.status, 'completed');
  assert.equal(latestFact.roundId, completeEvt.data.roundId);
  const since = await app.request('GET', `/api/waterfall/similarity/rounds?artistId=${artistId}&afterCompletedSeq=0`);
  assert.equal(since.status, 200);
  assert.equal(since.body.rounds.length, 1);
  assert.equal(latestFact.clusters.length, 1, '真实执行链必须落出一个簇');

  const items = (await app.request('GET', '/api/waterfall')).body.items;
  assert.equal(
    items.find((item) => item.workId === workIds[0])?.clusterId,
    latestFact.clusters[0].id,
    'GET /api/waterfall 的卡片必须带域读面同一个簇身份',
  );

  const notified = [];
  const session = createSimilaritySession({
    storage: { getItem: () => '0', setItem: () => {} },
    selectedArtists: () => [artistId],
    notify: (detail) => notified.push(detail),
    fetchRound: async (id, roundId) => {
      const res = await app.request('GET', `/api/waterfall/similarity/round?artistId=${id}&roundId=${roundId}`);
      assert.equal(res.status, 200);
      return res.body;
    },
    fetchSince: async () => ({ rounds: [], nextCompletedSeq: 1 }),
  });
  let appliedCount = 0;
  session.subscribeApplied(() => { appliedCount += 1; return true; });
  await session.handleWaterfallEvent(completeEvt.data);
  assert.equal(appliedCount, 1);
  assert.deepEqual(notified.map((d) => d.roundId), [completeEvt.data.roundId]);
  sse.close();
});

test('689 零订阅者仍交付通知、游标照常推进；挂上订阅者后恰应用一次', async () => {
  const artistId = 1;
  const fact = { status: 'completed', roundId: 77, completedSeq: 5 };
  const makeStorage = () => {
    const values = new Map([['similarity_cursor_1', '0']]);
    const writes = [];
    return {
      writes,
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => { writes.push([key, value]); values.set(key, value); },
    };
  };
  const createSession = (storage, sink) => createSimilaritySession({
    storage,
    selectedArtists: () => [artistId],
    notify: (detail) => sink.push(detail),
    fetchRound: async () => fact,
    fetchSince: async (_artistId, after = null) => {
      const rows = after != null && fact.completedSeq > after ? [{ roundId: fact.roundId, completedSeq: fact.completedSeq }] : [];
      return { rounds: rows, nextCompletedSeq: rows.length ? fact.completedSeq : (after ?? 0) };
    },
  });

  const unwatchedStorage = makeStorage();
  const unwatchedNotified = [];
  const unwatched = createSession(unwatchedStorage, unwatchedNotified);
  await unwatched.handleWaterfallEvent({ kind: 'similarity-complete', artistId, roundId: fact.roundId });
  assert.deepEqual(unwatchedStorage.writes, [['similarity_cursor_1', '5']]);
  assert.deepEqual(unwatchedNotified.map((d) => d.roundId), [fact.roundId]);

  const watchedStorage = makeStorage();
  const watchedNotified = [];
  const watched = createSession(watchedStorage, watchedNotified);
  let appliedCount = 0;
  watched.subscribeApplied(() => { appliedCount += 1; return true; });
  await watched.handleWaterfallEvent({ kind: 'similarity-complete', artistId, roundId: fact.roundId });
  assert.equal(appliedCount, 1);
  assert.deepEqual(watchedNotified.map((d) => d.roundId), [fact.roundId]);
  assert.deepEqual(watchedStorage.writes.map(([key]) => key), [`similarity_cursor_${artistId}`]);
});
