// B06 M3 seq 746 (GM-230): 后台在途 P 站封面入池排队后被可见排程或 getCover 命中，原地升档 preview 并先于其余后台任务获准。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { createCoverCache } from '../../../src/server/cover/cache.js';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';
import { createCoverRoutes } from '../../../src/server/cover/routes.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { LIMITS } from '../../../src/server/platform/limits.js';
import { FULL } from '../../unit/platform/port-pool-helpers.js';

test('746 F02 后台在途 P 站封面排队时被可见排程或 getCover 命中，原地升档 preview 先于其余后台任务获准', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-746-promote-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const png = await sharp({
    create: { width: 20, height: 20, channels: 3, background: { r: 90, g: 160, b: 220 } },
  }).png().toBuffer();

  const pool = createPortPool();
  const port = LIMITS.PORT_CANDIDATES[0];
  pool.setQualification(port, FULL);
  const held = [];
  for (let i = 0; i < LIMITS.IMAGE_SLOTS_PER_PORT; i += 1) {
    held.push(await pool.acquire({ kind: 'image', category: 'preview', tier: 'preview', accountUid: 'u1', batchCount: 0 }).wait);
  }
  t.after(() => { for (const g of held) g.release(); });

  const initialTiers = [];
  const accepted = [];
  const timers = [];
  const handles = [];
  const cache = createCoverCache({ dataDir: dir });
  const generator = createCoverGenerator({
    cache,
    pool: {
      acquire(task) {
        if (task.kind === 'ajax') return pool.acquire(task);
        initialTiers.push(task.tier);
        const h = pool.acquire(task);
        handles.push(h);
        return h;
      },
    },
    factsOf: (id) => ({
      workId: id,
      artistId: 1,
      pageKey: null,
      relPath: null,
      versions: [{ source: 'P', sourcePid: String(id), status: 'ok' }],
    }),
    priority: { pick: () => 'P' },
    clients: () => ({
      origin: 'https://fixture.invalid',
      fetchIllustPages: async (id) => {
        return { ok: true, pages: [{ coverUrl: `https://fixture.invalid/${id}.png` }] };
      },
    }),
    session: () => ({ cookies: 'sid=1', accountUid: 'u1' }),
    readBytes: () => { throw new Error('ENOENT'); },
    fetchRemote: async url => {
      accepted.push(Number(new URL(url).pathname.slice(1, -4)));
      return { ok: true, status: 200, headers: {}, body: png };
    },
    scheduleTimer: (fn) => { timers.push(fn); return fn; },
    concurrency: 2,
  });

  // 1) 先由 rest 入队两个后台任务（2 先于 1 入池）
  generator.schedule({ rest: [{ workId: 2 }, { workId: 1 }] });
  await new Promise((resolve) => {
    const check = () => (initialTiers.length === 2 ? resolve() : setTimeout(check, 5));
    check();
  });
  assert.deepEqual(initialTiers, ['background', 'background']);

  // 2) 作品 1 此时滑入可见区并发起前台 getCover：共享同一在途任务并将池内等待升档为 preview
  generator.schedule({ visible: [{ workId: 1 }], imminent: [], rest: [] });
  const routes = createCoverRoutes({ generator, viewItemsOf: () => [] });
  const getRoute = routes.find((r) => r.method === 'GET' && r.path === '/api/cover/:workId');
  let status = 0;
  const getPromise = getRoute.handler({
    params: { workId: 1 },
    query: new URLSearchParams(),
    res: { writeHead(n) { status = n; }, end() {} },
  });

  // 不应误入退避；setTier 同档或非法档位返回 false，且支持双向切换后再切回 preview
  assert.equal(timers.length, 0);
  assert.equal(handles[1].setTier('preview'), false);
  assert.equal(handles[1].setTier('bad-tier'), false);
  assert.equal(handles[1].setTier('background'), true);
  assert.equal(handles[1].setTier('preview'), true);

  // 释放一个槽位后，升档后的 1 必须严格先于排在其前的 2 获准
  held.shift().release();
  await getPromise;
  await new Promise((resolve) => {
    const check = () => (cache.has(1, null) && cache.has(2, null) ? resolve() : setTimeout(check, 5));
    check();
  });
  assert.equal(status, 200);
  assert.deepEqual(accepted, [1, 2]);
});

test('746 F02 再次滚动后已离开缓冲区的在途封面降回 background，当前可见封面严格先获准', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-746-rescroll-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const png = await sharp({
    create: { width: 20, height: 20, channels: 3, background: { r: 60, g: 140, b: 190 } },
  }).png().toBuffer();

  const pool = createPortPool();
  pool.setQualification(LIMITS.PORT_CANDIDATES[0], FULL);
  const held = [];
  for (let i = 0; i < LIMITS.IMAGE_SLOTS_PER_PORT; i += 1) {
    held.push(await pool.acquire({ kind: 'image', category: 'preview', tier: 'preview', accountUid: 'u1', batchCount: 0 }).wait);
  }
  t.after(() => { for (const g of held) g.release(); });

  const initialTiers = [];
  const accepted = [];
  const generator = createCoverGenerator({
    cache: createCoverCache({ dataDir: dir }),
    pool: {
      acquire(task) {
        if (task.kind === 'ajax') return pool.acquire(task);
        initialTiers.push(task.tier);
        return pool.acquire(task);
      },
    },
    factsOf: (id) => ({
      workId: id,
      artistId: 1,
      pageKey: null,
      relPath: null,
      versions: [{ source: 'P', sourcePid: String(id), status: 'ok' }],
    }),
    priority: { pick: () => 'P' },
    clients: () => ({
      origin: 'https://fixture.invalid',
      fetchIllustPages: async (id) => {
        return { ok: true, pages: [{ coverUrl: `https://fixture.invalid/${id}.png` }] };
      },
    }),
    session: () => ({ cookies: 'sid=1', accountUid: 'u1' }),
    readBytes: () => { throw new Error('ENOENT'); },
    fetchRemote: async url => {
      accepted.push(Number(new URL(url).pathname.slice(1, -4)));
      return { ok: true, status: 200, headers: {}, body: png };
    },
    concurrency: 2,
  });

  // 1) 后台依次入池 2、1
  generator.schedule({ rest: [{ workId: 2 }, { workId: 1 }] });
  await new Promise((resolve) => {
    const check = () => (initialTiers.length === 2 ? resolve() : setTimeout(check, 5));
    check();
  });
  assert.deepEqual(initialTiers, ['background', 'background']);

  // 2) 先滚到使 2 可见（2 -> preview），再滚到 2 离开缓冲组且 1 可见（2 -> background，1 -> preview）
  generator.schedule({ visible: [{ workId: 2 }], imminent: [], rest: [] });
  generator.schedule({ visible: [{ workId: 1 }], imminent: [], rest: [] });

  held.shift().release();
  await new Promise((resolve) => {
    const check = () => (accepted.length === 2 ? resolve() : setTimeout(check, 5));
    check();
  });
  assert.deepEqual(accepted, [1, 2], '离开缓冲区的 2 必须让位于当前可见的 1');
});

test('746 F02 端口冷却到期后视口批量改档全部落定再统一仲裁，避免 2 抢走刚解冷槽位', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-746-cooldown-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const png = await sharp({
    create: { width: 20, height: 20, channels: 3, background: { r: 40, g: 180, b: 140 } },
  }).png().toBuffer();

  let now = 100000;
  const pool = createPortPool({ now: () => now });
  pool.setQualification(LIMITS.PORT_CANDIDATES[0], FULL);
  const held = [];
  for (let i = 0; i < LIMITS.IMAGE_SLOTS_PER_PORT; i += 1) {
    held.push(await pool.acquire({ kind: 'image', category: 'preview', tier: 'preview', accountUid: 'u1', batchCount: 0 }).wait);
  }
  t.after(() => { for (const g of held) g.release(); });

  const initialTiers = [];
  const accepted = [];
  const generator = createCoverGenerator({
    cache: createCoverCache({ dataDir: dir }),
    pool: {
      acquire(task) {
        if (task.kind === 'ajax') return pool.acquire(task);
        initialTiers.push(task.tier);
        return pool.acquire(task);
      },
    },
    factsOf: (id) => ({
      workId: id,
      artistId: 1,
      pageKey: null,
      relPath: null,
      versions: [{ source: 'P', sourcePid: String(id), status: 'ok' }],
    }),
    priority: { pick: () => 'P' },
    clients: () => ({
      origin: 'https://fixture.invalid',
      fetchIllustPages: async (id) => {
        now += LIMITS.AJAX_SLOW_BATCH_MIN_INTERVAL_MS;
        return { ok: true, pages: [{ coverUrl: `https://fixture.invalid/${id}.png` }] };
      },
    }),
    session: () => ({ cookies: 'sid=1', accountUid: 'u1' }),
    readBytes: () => { throw new Error('ENOENT'); },
    fetchRemote: async url => {
      accepted.push(Number(new URL(url).pathname.slice(1, -4)));
      return { ok: true, status: 200, headers: {}, body: png };
    },
    concurrency: 2,
  });

  // 1) 2、1 后台入池后将 2 升档为 preview
  generator.schedule({ rest: [{ workId: 2 }, { workId: 1 }] });
  await new Promise((resolve) => {
    const check = () => (initialTiers.length === 2 ? resolve() : setTimeout(check, 5));
    check();
  });
  generator.schedule({ visible: [{ workId: 2 }], imminent: [], rest: [] });

  // 2) 端口 429 冷却且释放一个图片槽（冷却期内不授予），随后时钟推进到解冷
  const res = await pool.run(
    { kind: 'ajax', category: 'catalog', tier: 'background', accountUid: 'u1', batchCount: 0 },
    async () => ({ outcome: 'http_429', retryAfter: 2 }),
  );
  assert.equal(res.outcome, 'http_429');
  held.shift().release();
  assert.equal(accepted.length, 0);
  now += 2001;

  // 3) 视口滚到 1 可见、2 离开：同步先降 2 后升 1，微任务统一仲裁必须先授 1 再授 2
  generator.schedule({ visible: [{ workId: 1 }], imminent: [], rest: [] });
  await new Promise((resolve) => {
    const check = () => (accepted.length === 2 ? resolve() : setTimeout(check, 5));
    check();
  });
  assert.deepEqual(accepted, [1, 2]);
});

test('746 F02 冷却到期后新视图升档旧等待项并启动新后台项时，新后台入队统一经 arbitrate 授槽', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-746-new-rest-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const png = await sharp({
    create: { width: 20, height: 20, channels: 3, background: { r: 100, g: 120, b: 210 } },
  }).png().toBuffer();

  let now = 100000;
  const pool = createPortPool({ now: () => now });
  pool.setQualification(LIMITS.PORT_CANDIDATES[0], FULL);
  const held = [];
  for (let i = 0; i < LIMITS.IMAGE_SLOTS_PER_PORT; i += 1) {
    held.push(await pool.acquire({ kind: 'image', category: 'preview', tier: 'preview', accountUid: 'u1', batchCount: 0 }).wait);
  }
  t.after(() => { for (const g of held) g.release(); });

  const accepted = [];
  const generator = createCoverGenerator({
    cache: createCoverCache({ dataDir: dir }),
    pool,
    factsOf: (id) => ({
      workId: id,
      artistId: 1,
      pageKey: null,
      relPath: null,
      versions: [{ source: 'P', sourcePid: String(id), status: 'ok' }],
    }),
    priority: { pick: () => 'P' },
    clients: () => ({
      origin: 'https://fixture.invalid',
      fetchIllustPages: async (id) => {
        now += LIMITS.AJAX_SLOW_BATCH_MIN_INTERVAL_MS;
        return { ok: true, pages: [{ coverUrl: `https://fixture.invalid/${id}.png` }] };
      },
    }),
    session: () => ({ cookies: 'sid=1', accountUid: 'u1' }),
    readBytes: () => { throw new Error('ENOENT'); },
    fetchRemote: async url => {
      accepted.push(Number(new URL(url).pathname.slice(1, -4)));
      return { ok: true, status: 200, headers: {}, body: png };
    },
    concurrency: 2,
  });

  const { createCoverRoutes } = await import('../../../src/server/cover/routes.js');
  const scheduleRoute = createCoverRoutes({
    generator,
    viewItemsOf: (id) => (id === 'prior' ? [{ workId: 1 }] : [{ workId: 1 }, { workId: 2 }]),
  }).find((r) => r.path === '/api/cover/schedule');

  // 1) 1 先在后台排队，端口 429 冷却期间释放 1 个图片槽（冷却期内不授予）
  scheduleRoute.handler({ body: { viewId: 'prior', visible: [], imminent: [] } });
  await t.waitFor(() => assert.equal(generator.busyCount(), 1));
  await new Promise(resolve => setImmediate(resolve));
  const r = await pool.run(
    { kind: 'ajax', category: 'catalog', tier: 'background', accountUid: 'u1', batchCount: 0 },
    async () => ({ outcome: 'http_429', retryAfter: 2 }),
  );
  assert.equal(r.outcome, 'http_429');
  held.shift().release();
  assert.equal(accepted.length, 0);

  // 2) 冷却到期后新视口把 1 放 visible 并展开后台 2：新后台 2 入队后须经 arbitrate 先授 1 再授 2
  now += 2001;
  scheduleRoute.handler({ body: { viewId: 'reopen', visible: [{ workId: 1 }], imminent: [] } });
  await new Promise((resolve) => {
    const check = () => (accepted.length === 2 ? resolve() : setTimeout(check, 5));
    check();
  });
  assert.deepEqual(accepted, [1, 2]);
});
