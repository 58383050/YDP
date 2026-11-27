// B05 M5 集成（R2-B03）：真实 HTTP 相似读面与单一 SSE 事件契约。
// 组合根按生产装配：瀑布流域（唯一装配）→ 相似域 → 路由；只用域导出的 read／drive
// 两个生产面，不拿域内部实例（repository／runner／admission／executor）绕过边。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import sharp from 'sharp';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createWaterfallRoutes } from '../../../src/server/waterfall/routes.js';
import { createReveal } from '../../../src/server/waterfall/reveal.js';
import { createSimilarityDomain } from '../../../src/server/wiring/similarity.js';
import { createEventStream, WATERFALL_CHANGED } from '../../../src/server/artist-panel/stream.js';
import { createPanelRoutes } from '../../../src/server/artist-panel/routes.js';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';
import { createHandler } from '../../../src/server/http.js';
import { listenFree } from '../_listen.js';

// 封面字节由 @B06 供货；本用例只按该注入接缝给同字节封面，让真实执行链判出 match。
async function noisePng(seed) {
  const raw = Buffer.alloc(48 * 48 * 3);
  for (let i = 0; i < raw.length; i += 1) raw[i] = (seed * 43 + i * 67) % 251;
  return sharp(raw, { raw: { width: 48, height: 48, channels: 3 } }).png().toBuffer();
}

async function waitFor(check, { timeout = 5000 } = {}) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if (await check()) return true;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  return false;
}

async function readFrames(reader, wanted) {
  const decoder = new TextDecoder();
  const frames = [];
  const collect = (async () => {
    let buffer = '';
    while (frames.length < wanted) {
      const chunk = await reader.read();
      if (chunk.done) break;
      buffer += decoder.decode(chunk.value, { stream: true });
      for (let end = buffer.indexOf('\n\n'); end >= 0; end = buffer.indexOf('\n\n')) {
        const frame = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        if (frame.startsWith('event:')) frames.push(frame);
      }
    }
    return frames;
  })();
  let timer;
  await Promise.race([collect, new Promise((resolve) => { timer = setTimeout(resolve, 5000); })]);
  clearTimeout(timer);
  return frames;
}

test('689 真实路由返回相似读面，DPY 无关 SSE 只发 waterfall-changed 详情', async (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const workId = env.seed.work({ source: 'Y', sourcePid: '1', postedAt: 100 });
  const peerId = env.seed.work({ source: 'Y', sourcePid: '2', postedAt: 200 });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: peerId });

  const cover = await noisePng(7);
  const stream = createEventStream();
  const published = [];
  // 读面延迟取值注入（与组合根同型，R2-B03）：两域构造顺序不敏感。
  const waterfall = createWaterfallDomain({
    db: env.db,
    identityRepo: env.identityRepo,
    crawlRepo: env.crawlRepo,
    libraryRepo: env.libraryRepo,
    adapterRegistry: env.adapterRegistry,
    similarityRead: () => similarity.read,
    clock: env.clock,
  });
  const similarity = createSimilarityDomain({
    db: env.db,
    crawlRepo: env.crawlRepo,
    waterfallFoundation: {
      repository: waterfall.repository,
      orderProjection: waterfall.orderProjection,
    },
    identityRepo: env.identityRepo,
    coverProvider: {
      factsOf: async (pair) => [
        { workId: pair.workId, pageKey: pair.pageKey, cover, coverState: 'ready' },
        { workId: pair.peerWorkId, pageKey: pair.peerPageKey, cover, coverState: 'ready' },
      ],
      coverOf: () => cover,
    },
    publish: (detail) => {
      published.push(detail);
      stream.publish(WATERFALL_CHANGED, detail);
    },
    clock: env.clock,
  });
  const routes = [
    ...createWaterfallRoutes({
      domain: waterfall,
      reveal: createReveal({ libraryRoot: () => env.libraryRepo.getConfig().libraryRoot }),
      drive: similarity.drive,
    }),
    ...createPanelRoutes({ repo: env.identityRepo, health: {}, stream, societies: null }),
  ];
  const server = http.createServer(createHandler({ routes, staticRoot: env.dir }));
  const port = await listenFree(server);
  const origin = `http://127.0.0.1:${port}`;

  const streamRes = await fetch(`${origin}/api/artist-panel/stream`);
  assert.equal(streamRes.status, 200);
  assert.equal(stream.subscriberCount, 1, 'SSE 订阅必须先建立，事件才能被同一消费方读到');
  const reader = streamRes.body.getReader();
  t.after(() => {
    Promise.resolve(reader.cancel()).catch(() => {});
    server.closeAllConnections();
    return new Promise((resolve) => server.close(resolve));
  });

  // 进页驱动是唯一生产入口（GET /api/waterfall 同一调用）：开轮并推进到完成。
  similarity.drive.onEntry();
  const completed = await waitFor(async () => {
    const res = await fetch(`${origin}/api/waterfall/similarity/round?artistId=${artistId}`);
    return res.status === 200 && (await res.json()).status === 'completed';
  });
  assert.ok(completed, `进页驱动必须把轮推进到完成，实得 ${JSON.stringify(published)}`);
  assert.ok(published.some((detail) => detail.kind === 'similarity-started'), '开轮事实必须发布');
  const completeDetail = published.find((detail) => detail.kind === 'similarity-complete');
  assert.ok(completeDetail, `完成事实必须发布，实得 ${JSON.stringify(published)}`);

  const frames = await readFrames(reader, 2);
  const events = frames.map((frame) => ({
    name: /^event:\s*(.+)$/m.exec(frame)?.[1],
    data: JSON.parse(/^data:\s*(.+)$/m.exec(frame)?.[1]),
  }));
  assert.ok(events.some((event) => event.name === 'waterfall-changed' && event.data.kind === 'similarity-started'));
  const complete = events.find((event) => event.name === 'waterfall-changed' && event.data.kind === 'similarity-complete');
  assert.ok(complete, '完成事实必须作为 waterfall-changed 的 data 发出，而不是事件名的字符串数据');
  assert.equal(events.some((event) => event.name === 'crawl-changed' && event.data === 'waterfall-changed'), false);

  const latest = await fetch(`${origin}/api/waterfall/similarity/round?artistId=${artistId}`);
  assert.equal(latest.status, 200);
  const latestFact = await latest.json();
  assert.equal(latestFact.status, 'completed');
  assert.equal(latestFact.roundId, complete.data.roundId);
  const since = await fetch(`${origin}/api/waterfall/similarity/rounds?artistId=${artistId}&afterCompletedSeq=0`);
  assert.equal(since.status, 200);
  assert.equal((await since.json()).rounds.length, 1);
  // view 消费的是域读面导出的簇事实，不是仓库方法这一层：GET /api/waterfall 的卡片带 clusterId。
  // 该簇由真实执行链判出（同字节封面 → match），不经仓库直写。
  assert.equal(latestFact.clusters.length, 1, '真实执行链必须落出一个簇');
  const viewRes = await fetch(`${origin}/api/waterfall`);
  assert.equal(viewRes.status, 200);
  const items = (await viewRes.json()).items;
  assert.equal(
    items.find((item) => item.workId === workId)?.clusterId,
    latestFact.clusters[0].id,
    'GET /api/waterfall 的卡片必须带域读面同一个簇身份',
  );

  const notified = [];
  // 684 ①：无游标 ⇒ 只建基线、不消费；本例证真实路由的完成事实，起点是已建立的水位 0。
  const storage = { getItem: () => '0', setItem: () => {} };
  const session = createSimilaritySession({
    storage,
    selectedArtists: () => [artistId],
    notify: (detail) => notified.push(detail),
    fetchRound: async (id, roundId) => {
      const res = await fetch(`${origin}/api/waterfall/similarity/round?artistId=${id}&roundId=${roundId}`);
      assert.equal(res.status, 200);
      return res.json();
    },
    fetchSince: async () => ({ rounds: [], nextCompletedSeq: 1 }),
  });
  // 零订阅者不算已应用（R2-B06/N-04）：先挂真实视图订阅者，完成事实才可提交。
  let appliedCount = 0;
  session.subscribeApplied(() => {
    appliedCount += 1;
    return true;
  });
  await session.handleWaterfallEvent(complete.data);
  assert.equal(appliedCount, 1, '视图订阅者必须恰被应用一次（回调无参）');
  assert.deepEqual(notified.map((detail) => detail.roundId), [complete.data.roundId]);
});

test('689 零订阅者仍交付通知、游标照常推进；挂上订阅者后恰应用一次', async () => {
  const artistId = 1;
  const fact = { status: 'completed', roundId: 77, completedSeq: 5 };
  const makeStorage = () => {
    // 684 ①：无游标 ⇒ 只建基线、不消费；本例证零订阅者守卫，起点是已建立的水位 0。
    const values = new Map([['similarity_cursor_1', '0']]);
    const writes = [];
    return {
      writes,
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => {
        writes.push([key, value]);
        values.set(key, value);
      },
    };
  };
  const createSession = (storage, sink) => createSimilaritySession({
    storage,
    selectedArtists: () => [artistId],
    notify: (detail) => sink.push(detail),
    fetchRound: async () => fact,
    // 与 repository.listCompletedRoundsAfter 同契约（S-02）：游标只经批次走查推进。
    fetchSince: async (_artistId, after = null) => {
      const rows = after != null && fact.completedSeq > after ? [{ roundId: fact.roundId, completedSeq: fact.completedSeq }] : [];
      return { rounds: rows, nextCompletedSeq: rows.length ? fact.completedSeq : (after ?? 0) };
    },
  });

  const unwatchedStorage = makeStorage();
  const unwatchedNotified = [];
  const unwatched = createSession(unwatchedStorage, unwatchedNotified);
  await unwatched.handleWaterfallEvent({ kind: 'similarity-complete', artistId, roundId: fact.roundId });
  assert.deepEqual(unwatchedStorage.writes, [['similarity_cursor_1', '5']], '离页非停止条件（N-01）：已交付轮照常推进、只写一次');
  assert.deepEqual(
    unwatchedNotified.map((detail) => detail.roundId),
    [fact.roundId],
    '零订阅者仍交付完成通知恰一次（离页也执行，m5-plan:689）',
  );

  const watchedStorage = makeStorage();
  const watchedNotified = [];
  const watched = createSession(watchedStorage, watchedNotified);
  let appliedCount = 0;
  watched.subscribeApplied(() => {
    appliedCount += 1;
    return true;
  });
  await watched.handleWaterfallEvent({ kind: 'similarity-complete', artistId, roundId: fact.roundId });
  assert.equal(appliedCount, 1, '有订阅者时必须被调用一次（回调无参）');
  assert.deepEqual(watchedNotified.map((detail) => detail.roundId), [fact.roundId]);
  assert.deepEqual(watchedStorage.writes.map(([key]) => key), [`similarity_cursor_${artistId}`], '应用成功后写一次游标');
});
