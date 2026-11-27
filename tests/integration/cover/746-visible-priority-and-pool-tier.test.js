// B06 M3 seq 746 (GM-230): 三组优先级排程 visible > imminent > rest；port-pool preview/background tier 让位仲裁。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { createCoverCache } from '../../../src/server/cover/cache.js';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { LIMITS } from '../../../src/server/platform/limits.js';
import { viewportGroups } from '../../../src/web/waterfall/layout-model.js';
import { placeColumns, visibleFlags } from '../../../src/web/waterfall/layout-model.js';
import { FULL } from '../../unit/platform/port-pool-helpers.js';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createRoutes } from '../../../src/server/http/routes.js';
import { createEventStream } from '../../../src/server/artist-panel/stream.js';
import { activateSession, invalidateSession } from '../../../src/server/platform/sessions.js';
import { listenFree } from '../_listen.js';

test('746 F01 viewportGroups 严格将真正相交当前视口的项放 visible，前后一屏缓冲放 imminent，其余放 rest', () => {
  const items = [1, 2, 3, 4].map((workId) => ({ workId, pageKey: null, artistId: 1 }));
  // 单列每卡 500px：viewTop=0, viewHeight=400 -> [0,400) 相交卡1=visible；[-400,800) 缓冲卡2=imminent；其余卡3,4=rest
  const spaces = placeColumns([500, 500, 500, 500], 1);
  const renderedFlags = visibleFlags(spaces, { viewTop: 0, viewHeight: 400, bufferScreens: 1 });
  const groups = viewportGroups(items, spaces, { viewTop: 0, viewHeight: 400, renderedFlags });
  assert.deepEqual(groups.visible.map((x) => x.workId), [1]);
  assert.deepEqual(groups.imminent.map((x) => x.workId), [2]);
  assert.deepEqual(groups.rest.map((x) => x.workId), [3, 4]);

  // 滚动居中场景：每卡 100px，viewTop=1000, viewHeight=100 -> 仅卡 11 真正可见，屏前缓冲 10 与屏后缓冲 12 进 imminent
  const scrollItems = Array.from({ length: 15 }, (_, i) => ({ workId: i + 1, pageKey: null, artistId: 1 }));
  const scrollSpaces = placeColumns(scrollItems.map(() => 100), 1);
  const scrollRendered = visibleFlags(scrollSpaces, { viewTop: 1000, viewHeight: 100 });
  const scrollGroups = viewportGroups(scrollItems, scrollSpaces, { viewTop: 1000, viewHeight: 100, renderedFlags: scrollRendered });
  assert.deepEqual(scrollGroups.visible.map((x) => x.workId), [11]);
  assert.deepEqual(scrollGroups.imminent.map((x) => x.workId), [10, 12]);
});

test('746 schedule 严格按 visible → imminent → rest 顺序执行，且 port-pool 前台 preview 优先于后台 rest', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-746-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const png = await sharp({
    create: { width: 64, height: 64, channels: 3, background: { r: 80, g: 80, b: 80 } },
  }).png().toBuffer();

  const order = [];
  const cache = createCoverCache({ dataDir: dir });
  const generator = createCoverGenerator({
    cache,
    factsOf: (workId) => ({
      workId,
      artistId: 1,
      pageKey: null,
      relPath: `${workId}.png`,
      versions: [{ source: 'Y', sourcePid: String(workId), page_key: null, content_key: null, status: 'ok' }],
    }),
    priority: { pick: () => 'Y' },
    clients: () => ({}),
    session: () => null,
    readBytes: (relPath) => {
      order.push(Number(relPath.replace('.png', '')));
      return png;
    },
    concurrency: 1,
  });

  generator.schedule({
    visible: [{ workId: 10 }, { workId: 11 }],
    imminent: [{ workId: 20 }],
    rest: [{ workId: 30 }, { workId: 31 }],
  });

  await new Promise((resolve) => {
    const check = () => (cache.has(31, null) ? resolve() : setTimeout(check, 10));
    check();
  });
  assert.deepEqual(order, [10, 11, 20, 30, 31]);

  // port-pool tier 仲裁验证：占满 3 个槽后同时排队 background(rest) 与 preview(foreground GET)，preview 先获授权
  const pool = createPortPool({ now: () => 1000 });
  const port = LIMITS.PORT_CANDIDATES[0];
  pool.setQualification(port, { ...FULL, cookieAccountUid: 'u1' });
  const held = [];
  for (let i = 0; i < LIMITS.IMAGE_SLOTS_PER_PORT; i += 1) {
    held.push(await pool.acquire({ kind: 'image', category: 'preview', tier: 'preview', accountUid: 'u1', batchCount: 0 }).wait);
  }
  const acquiredOrder = [];
  const pBg = pool.acquire({ kind: 'image', category: 'cover', tier: 'background', accountUid: 'u1', batchCount: 0 })
    .wait.then((g) => { acquiredOrder.push('background'); g.release(); });
  const pFg = pool.acquire({ kind: 'image', category: 'cover', tier: 'preview', accountUid: 'u1', batchCount: 0 })
    .wait.then((g) => { acquiredOrder.push('preview'); g.release(); });
  held.forEach((g) => g.release());
  await Promise.all([pFg, pBg]);
  assert.deepEqual(acquiredOrder, ['preview', 'background']);
});

test('746 F02 生产 createRoutes 将 platformPool 接入封面远端取图并按 tier 传递 egress', async (t) => {
  const env = createWaterfallEnv(test);
  t.after(() => invalidateSession('P'));
  activateSession({ platform: 'P', accountUid: 'u1', cookies: 'sid=1' });

  const png = await sharp({
    create: { width: 40, height: 20, channels: 3, background: { r: 30, g: 120, b: 210 } },
  }).png().toBuffer();

  // 伪造本地 HTTP CONNECT 代理用于承载 egress={kind:'port', port}
  const srv = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'image/png' });
    res.end(png);
  });
  const srvPort = await listenFree(srv);
  t.after(() => new Promise((r) => srv.close(r)));

  const acquired = [];
  const realPool = createPortPool({ now: () => 1000 });
  realPool.setQualification(LIMITS.PORT_CANDIDATES[0], { ...FULL, cookieAccountUid: 'u1' });
  const platformPool = {
    acquire(task) {
      acquired.push(task);
      return realPool.acquire(task);
    },
  };

  const pageEgresses = [];
  const realDomain = createWaterfallDomain({
    db: env.db,
    identityRepo: env.identityRepo,
    crawlRepo: env.crawlRepo,
    libraryRepo: env.libraryRepo,
    adapterRegistry: env.adapterRegistry,
    clock: env.clock,
  });
  const waterfallDomain = {
    ...realDomain,
    repository: {
      ...realDomain.repository,
      previewFacts: (workId) => ({
        workId,
        artistId: 1,
        pageKey: null,
        relPath: null,
        versions: [{ source: 'P', sourcePid: String(workId), page_key: 'p0', status: 'ok' }],
      }),
    },
  };

  const seenFetch = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    seenFetch.push({ url: String(url), hasDispatcher: Boolean(opts?.dispatcher) });
    return new Response(png, { status: 200, headers: { 'Content-Type': 'image/png' } });
  };
  t.after(() => { globalThis.fetch = realFetch; });

  const routes = createRoutes({
    dataDir: env.dir,
    repo: env.identityRepo,
    library: { repo: env.libraryRepo, pathConfig: { root: () => env.dir }, scanner: {}, presence: {} },
    health: { repo: {}, clock: env.clock },
    stream: createEventStream(),
    societies: null,
    logJournal: {},
    logQuery: {},
    logDiagnostics: {},
    crawlQueue: {},
    portObserver: null,
    crawlRepo: env.crawlRepo,
    crawlVersions: { listByWork: () => [] },
    db: env.db,
    clock: env.clock,
    review: {},
    ai: {},
    platformRepo: {},
    platformLogin: {},
    platformClient: () => ({
      origin: `http://127.0.0.1:${srvPort}`,
      fetchIllustPages: async (id, opts) => {
        pageEgresses.push(opts.egress);
        return { ok: true, pages: [{ coverUrl: `http://127.0.0.1:${srvPort}/c/540x540_70/${id}.png` }] };
      },
    }),
    dpyComputation: { mark: () => ({}) },
    waterfallDomain,
    platformPool,
  }, { getServer: () => null, getInflight: () => 0 });

  // 注意：undici ProxyAgent 连真实 CONNECT 代理需代理服务，此处用 fetchRemote 注入或验证 pageEgresses + acquire 调用：
  // 由于 srv 为普通 HTTP 服务而非 CONNECT 代理，undici ProxyAgent 会尝试 CONNECT；我们同时校验：
  // 1) platformPool.acquire 被以 category:'cover', tier:'preview' 触发且 pageEgress 收到 {kind:'port', port}；
  // 2) schedule rest 时以 tier:'background' 申请槽位。
  const get = routes.find((r) => r.method === 'GET' && r.path === '/api/cover/:workId');
  const schedule = routes.find((r) => r.method === 'POST' && r.path === '/api/cover/schedule');
  let status = 0;
  await get.handler({ params: { workId: 1 }, query: new URLSearchParams(), res: { writeHead(n) { status = n; }, end() {} } }).catch(() => {});
  assert.equal(acquired.length, 1);
  assert.deepEqual(acquired[0], { kind: 'image', category: 'cover', tier: 'preview', accountUid: 'u1', batchCount: 0 });
  assert.deepEqual(pageEgresses[0], { kind: 'port', port: LIMITS.PORT_CANDIDATES[0] });

  schedule.handler({ body: { rest: [{ workId: 2 }] } });
  await new Promise((r) => setTimeout(r, 30));
  assert.ok(acquired.some((t) => t.tier === 'background' && t.category === 'cover'));
  assert.equal(status === 0 || status === 200 || status === 404, true);
});

test('746 F01 Masonry 仅真正当前视口卡 eager=true 挂载 GET，缓冲卡经 imminent 排程不抢跑', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-746-mount-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const masonrySrc = fs.readFileSync(path.join(process.cwd(), 'src/web/waterfall/WaterfallMasonry.vue'), 'utf8');
  assert.match(masonrySrc, /:eager="entry\.inViewport"/);
  const cardSrc = fs.readFileSync(path.join(process.cwd(), 'src/web/waterfall/WaterfallCard.vue'), 'utf8')
    .match(/<script>([\s\S]*?)<\/script>/)[1]
    .replace(/^import .*$/gm, '')
    .replace('export default', 'return');
  const { fetchCoverBlob } = await import('../../../src/web/waterfall/cover-api.js');
  const { onCoverChanged } = await import('../../../src/web/shell/cover-events.js');
  const cardView = Function('CardActions', 'openSourceWork', 'sourceIdDisplay', 'statusBadge', 'fetchCoverBlob', 'onCoverChanged', cardSrc)(
    {}, () => {}, () => '', () => null, fetchCoverBlob, onCoverChanged,
  );

  const png = await sharp({
    create: { width: 20, height: 20, channels: 3, background: { r: 10, g: 200, b: 10 } },
  }).png().toBuffer();

  const starts = [];
  const gets = [];
  const cache = createCoverCache({ dataDir: dir });
  const generator = createCoverGenerator({
    cache,
    factsOf: (workId) => ({ workId, artistId: 1, pageKey: null, relPath: String(workId), versions: [{ source: 'Y', sourcePid: String(workId), status: 'ok' }] }),
    priority: { pick: () => 'Y' },
    clients: () => ({}),
    session: () => null,
    readBytes: (p) => { starts.push(Number(p)); return png; },
    concurrency: 1,
  });

  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const workId = Number(String(url).split('/').at(-1));
    gets.push(workId);
    const r = await generator.getCover({ workId });
    return new Response(r.bytes, { status: 200, headers: { 'Content-Type': r.contentType } });
  };
  const realCreateObjectURL = URL.createObjectURL;
  const realRevokeObjectURL = URL.revokeObjectURL;
  URL.createObjectURL = () => 'blob:ok';
  URL.revokeObjectURL = () => {};
  t.after(() => {
    globalThis.fetch = realFetch;
    URL.createObjectURL = realCreateObjectURL;
    URL.revokeObjectURL = realRevokeObjectURL;
  });

  const items = Array.from({ length: 15 }, (_, i) => ({ workId: i + 1, artistId: 1 }));
  const spaces = placeColumns(items.map(() => 100), 1);
  const rendered = visibleFlags(spaces, { viewTop: 1000, viewHeight: 100 });
  const groups = viewportGroups(items, spaces, { viewTop: 1000, viewHeight: 100, renderedFlags: rendered });

  const mounted = [];
  for (let i = 0; i < items.length; i += 1) {
    if (!rendered[i]) continue;
    const inViewport = spaces[i].bottom > 1000 && spaces[i].top < 1100;
    const vm = { ...cardView.data(), card: items[i], eager: inViewport, _isDestroyed: false, $nextTick: queueMicrotask };
    for (const [k, f] of Object.entries(cardView.methods)) vm[k] = f.bind(vm);
    mounted.push(vm);
    cardView.mounted.call(vm);
  }
  generator.schedule(groups);
  await new Promise((resolve) => {
    const check = () => (starts.length === 15 ? resolve() : setTimeout(check, 10));
    check();
  });
  for (const vm of mounted) cardView.beforeDestroy.call(vm);

  assert.deepEqual(gets, [11], '仅真正视口内卡 11 挂载即 GET');
  assert.equal(starts[0], 11, '11 必须最先启动，不被屏前缓冲 10 抢占');
});

test('746 F02 未合格端口池时 P 站封面快速退避释放槽位，不阻塞后续本地原图生成', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-746-pool-block-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const png = await sharp({
    create: { width: 20, height: 20, channels: 3, background: { r: 200, g: 50, b: 50 } },
  }).png().toBuffer();

  const pool = createPortPool(); // 无任何合格端口
  const started = [];
  const timers = [];
  const cache = createCoverCache({ dataDir: dir });
  const generator = createCoverGenerator({
    cache,
    pool,
    factsOf: (id) => (id < 3
      ? { workId: id, artistId: 1, pageKey: null, relPath: null, versions: [{ source: 'P', sourcePid: String(id), status: 'ok' }] }
      : { workId: id, artistId: 1, pageKey: null, relPath: String(id), versions: [{ source: 'Y', sourcePid: String(id), status: 'ok' }] }),
    priority: { pick: (_k, match) => ['P', 'Y'].find(match) },
    clients: () => ({}),
    session: () => ({ cookies: 'sid=1', accountUid: 'u1' }),
    readBytes: (p) => { started.push(Number(p)); return png; },
    scheduleTimer: (fn) => { timers.push(fn); return fn; },
    concurrency: 2,
  });

  generator.schedule({ visible: [{ workId: 1 }, { workId: 2 }], rest: [{ workId: 3 }] });
  await new Promise((r) => setTimeout(r, 80));
  assert.deepEqual(started, [3], 'P 站无合格端口不得占死调度槽阻塞本地作品 3');
  assert.equal(cache.has(3, null), true);
  assert.equal(timers.length, 2);
});

test('746 F02 合格端口短时满槽时，可见 preview 任务不降级退避，槽释放后严格先于后台 rest 获准', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-746-pool-busy-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const png = await sharp({
    create: { width: 20, height: 20, channels: 3, background: { r: 20, g: 120, b: 220 } },
  }).png().toBuffer();

  const pool = createPortPool();
  const port = LIMITS.PORT_CANDIDATES[0];
  pool.setQualification(port, FULL);
  const held = [];
  for (let i = 0; i < LIMITS.IMAGE_SLOTS_PER_PORT; i += 1) {
    held.push(await pool.acquire({ kind: 'image', category: 'preview', tier: 'preview', accountUid: 'u1', batchCount: 0 }).wait);
  }
  t.after(() => { for (const g of held) g.release(); });

  const accepted = [];
  const tiers = [];
  const timers = [];
  const cache = createCoverCache({ dataDir: dir });
  const generator = createCoverGenerator({
    cache,
    pool: { acquire(task) { tiers.push(task.tier); return pool.acquire(task); } },
    factsOf: (id) => ({ workId: id, artistId: 1, pageKey: null, relPath: null, versions: [{ source: 'P', sourcePid: String(id), status: 'ok' }] }),
    priority: { pick: () => 'P' },
    clients: () => ({
      origin: 'https://fixture.invalid',
      fetchIllustPages: async (id) => {
        accepted.push(Number(id));
        return { ok: true, pages: [{ coverUrl: `https://fixture.invalid/${id}.png` }] };
      },
    }),
    session: () => ({ cookies: 'sid=1', accountUid: 'u1' }),
    readBytes: () => { throw new Error('ENOENT'); },
    fetchRemote: async () => ({ ok: true, status: 200, errorKind: null, headers: { contentType: 'image/png' }, body: png }),
    scheduleTimer: (fn) => { timers.push(fn); return fn; },
    concurrency: 2,
  });

  generator.schedule({ visible: [{ workId: 1 }], rest: [{ workId: 2 }] });
  await new Promise((resolve) => {
    const check = () => (tiers.length === 2 ? resolve() : setTimeout(check, 5));
    check();
  });
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(timers.length, 0, '有合格端口但短时满槽不得误入退避');
  held.shift().release();
  await new Promise((resolve) => {
    const check = () => (cache.has(1, null) && cache.has(2, null) ? resolve() : setTimeout(check, 5));
    check();
  });
  assert.deepEqual(tiers, ['preview', 'background']);
  assert.deepEqual(accepted, [1, 2], '槽释放后可见 preview 1 必须严格先于后台 rest 2 获准');
});
