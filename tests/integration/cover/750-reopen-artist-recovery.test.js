// B06 M3 seq 750 (GM-313): 清理封面不立即重建，重开瀑布流排程全画师封面。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { createCoverCache } from '../../../src/server/cover/cache.js';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';
import { createCoverRoutes } from '../../../src/server/cover/routes.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('750 重开画师瀑布流触发 POST /api/cover/schedule 恢复全画师封面，按可见→即将可见→后台顺序且失败自动重试', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-750-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const png = await sharp({
    create: { width: 50, height: 50, channels: 3, background: { r: 120, g: 120, b: 120 } },
  }).png().toBuffer();

  const cache = createCoverCache({ dataDir: dir });
  for (const workId of [1, 2, 3, 4]) {
    cache.write({ workId, pageKey: null, artistId: 8, contentType: 'image/png', bytes: png });
  }

  let failWork2 = true;
  const attempted = [];
  const timers = [];
  const generator = createCoverGenerator({
    cache,
    factsOf: (workId) => ({
      workId,
      artistId: 8,
      pageKey: null,
      relPath: null,
      versions: [{ source: 'Y', sourcePid: String(workId), page_key: null, content_key: null, status: 'ok' }],
    }),
    priority: { pick: () => 'Y' },
    clients: () => ({
      fetchPosts: async ({ tags }) => {
        const pid = Number(tags.slice(3));
        attempted.push(pid);
        if (pid === 2 && failWork2) return { ok: false, outcome: 'connection', works: [] };
        return { ok: true, works: [{ fileUrl: `http://127.0.0.1/${pid}.png` }] };
      },
    }),
    session: () => null,
    readBytes: () => { throw new Error('ENOENT'); },
    fetchRemote: async () => ({ ok: true, status: 200, errorKind: null, headers: { contentType: 'image/png' }, body: png }),
    scheduleTimer: (fn, ms) => {
      const entry = { fn, ms };
      timers.push(entry);
      return entry;
    },
    concurrency: 1,
    retryDelayMs: 5000,
  });

  const routes = createCoverRoutes({ generator, viewItemsOf: () => [] });
  const purge = routes.find((r) => r.method === 'POST' && r.path === '/api/cover/purge-artist');
  const schedule = routes.find((r) => r.method === 'POST' && r.path === '/api/cover/schedule');

  // 1) 清理画师 8 封面 → 不立即批量重建
  let purgeStatus = 0;
  purge.handler({ body: { artistId: 8 }, res: { writeHead(n) { purgeStatus = n; }, end() {} } });
  assert.equal(purgeStatus, 204);
  assert.equal(cache.has(1, null), false);
  await new Promise((r) => setTimeout(r, 30));
  assert.deepEqual(attempted, []);

  // 2) 重开画师瀑布流：发送 schedule（1=visible, 2=imminent(首轮失败), 3,4=rest）
  const scheduled = schedule.handler({
    body: {
      visible: [{ workId: 1 }],
      imminent: [{ workId: 2 }],
      rest: [{ workId: 3 }, { workId: 4 }],
    },
  });
  assert.equal(scheduled.scheduled, 4);

  await new Promise((resolve) => {
    const check = () => (cache.has(4, null) ? resolve() : setTimeout(check, 10));
    check();
  });
  assert.deepEqual(attempted, [1, 2, 3, 4], '1(visible)→2(imminent,失败不阻塞)→3,4(rest)');
  assert.equal(cache.has(1, null), true);
  assert.equal(cache.has(2, null), false);
  assert.equal(cache.has(3, null), true);
  assert.equal(cache.has(4, null), true);
  assert.equal(timers.length, 1);

  // 3) 失败封面 2 后台自动重试恢复
  failWork2 = false;
  await timers[0].fn();
  await new Promise((resolve) => {
    const check = () => (cache.has(2, null) ? resolve() : setTimeout(check, 10));
    check();
  });
  assert.equal(cache.has(2, null), true);

  // 4) 前端 Masonry emit viewport → WaterfallPage 转发 scheduleCovers；单独查看画师接线
  const masonry = fs.readFileSync(path.join(ROOT, 'src/web/waterfall/WaterfallMasonry.vue'), 'utf8');
  const wfPage = fs.readFileSync(path.join(ROOT, 'src/web/waterfall/WaterfallPage.vue'), 'utf8');
  assert.match(masonry, /\$emit\(['"]viewport['"]/);
  assert.match(wfPage, /@viewport="scheduleCovers"/);
  assert.match(wfPage, /viewingArtistId/);
});

test('750 F01 多页视图（45 件 / 2 页）滚动保留未清理后台队列，且单独查看画师真实切换视图并触发该画师排程', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-750-f01-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const { createSnapshotStore } = await import('../../../src/server/waterfall/snapshot.js');
  const { createWaterfallView } = await import('../../../src/server/waterfall/view.js');
  const { createWaterfallRoutes } = await import('../../../src/server/waterfall/routes.js');
  const { viewQuery } = await import('../../../src/web/waterfall/request-query.js');
  const { placeColumns, visibleFlags, viewportGroups } = await import('../../../src/web/waterfall/layout-model.js');
  const { createCoverScheduler } = await import('../../../src/web/waterfall/cover-api.js');
  const png = await sharp({
    create: { width: 20, height: 20, channels: 3, background: { r: 60, g: 90, b: 120 } },
  }).png().toBuffer();

  const items = Array.from({ length: 45 }, (_, i) => ({ workId: i + 1, artistId: 8, pageKey: null, sources: [] }));
  const artist9Items = [{ workId: 101, artistId: 9, pageKey: null, sources: [] }];
  const allItems = [...items, ...artist9Items];
  const waterfallView = createWaterfallView({
    selectedArtistIds: () => [8],
    siteOriginOf: () => 'https://example.invalid',
    orderProjection: {
      orderKeys({ artistIds }) {
        return allItems.filter((c) => artistIds.includes(c.artistId)).map((card) => ({ card }));
      },
    },
  });
  const store = createSnapshotStore();
  const page1 = waterfallView.buildView({ strict: null });
  assert.equal(page1.pageCount, 2);
  assert.equal(page1.items.length, 40);

  let releaseFirst;
  let firstStarted = false;
  const gate = new Promise((r) => { releaseFirst = r; });
  const cache = createCoverCache({ dataDir: dir });
  const generator = createCoverGenerator({
    cache,
    factsOf: (workId) => ({
      workId,
      artistId: workId === 101 ? 9 : 8,
      pageKey: null,
      relPath: workId === 11 ? null : `${workId}.png`,
      versions: [{ source: 'Y', sourcePid: String(workId), status: 'ok' }],
    }),
    priority: { pick: () => 'Y' },
    clients: () => ({ fetchPosts: async () => ({ ok: true, works: [{ fileUrl: 'http://127.0.0.1/11.png' }] }) }),
    session: () => null,
    readBytes: () => png,
    fetchRemote: async () => {
      firstStarted = true;
      await gate;
      return { ok: true, status: 200, errorKind: null, headers: { contentType: 'image/png' }, body: png };
    },
    concurrency: 1,
  });

  const routes = createCoverRoutes({ generator, viewItemsOf: waterfallView.itemsOf });
  const scheduleRoute = routes.find((r) => r.method === 'POST' && r.path === '/api/cover/schedule');

  const spaces = placeColumns(page1.items.map(() => 100), 1);
  const renderedFlags = visibleFlags(spaces, { viewTop: 1000, viewHeight: 100 });
  const groups = viewportGroups(page1.items, spaces, { viewTop: 1000, viewHeight: 100, renderedFlags });
  assert.deepEqual(groups.visible.map((x) => x.workId), [11]);

  let currentViewId = page1.viewId;
  const sched = createCoverScheduler({
    viewIdOf: () => currentViewId,
    send: (body) => scheduleRoute.handler({ body }),
  });

  const res = sched.onViewport(groups);
  assert.equal(res.scheduled, 45, '初开视图携带 viewId 排程包含未加载第 2 页的 41–45');
  await new Promise((resolve) => {
    const check = () => (firstStarted ? resolve() : setTimeout(check, 5));
    check();
  });

  // 在途期间普通滚动（scroll send rest=[]）：必须保留尚未完成的 41–45 后台恢复队列
  const look = { viewTop: 1100, viewHeight: 100 };
  const scrolled = viewportGroups(page1.items, spaces, { ...look, renderedFlags: visibleFlags(spaces, look) });
  sched.onViewport(scrolled);
  releaseFirst();

  await new Promise((resolve) => {
    const check = () => (Array.from({ length: 45 }, (_, i) => i + 1).every((id) => cache.has(id, null)) ? resolve() : setTimeout(check, 10));
    check();
  });

  // 单独查看未勾选画师 9：GET /api/waterfall?artistId=9 真实切换视图至画师 9 并以新 viewId 触发排程
  const wfRoutes = createWaterfallRoutes({ domain: { view: waterfallView, repository: {} }, reveal: {} });
  const getWf = wfRoutes.find((r) => r.method === 'GET' && r.path === '/api/waterfall');
  const soloView = getWf.handler({ query: viewQuery(null, 9) });
  assert.deepEqual(soloView.items.map((c) => c.artistId), [9]);
  assert.notEqual(soloView.viewId, page1.viewId);
  currentViewId = soloView.viewId;
  const soloSpaces = placeColumns(soloView.items.map(() => 100), 1);
  const soloGroups = viewportGroups(soloView.items, soloSpaces, { viewTop: 0, viewHeight: 100, renderedFlags: [true] });
  assert.equal(sched.onViewport(soloGroups).scheduled, 1);
  await new Promise((resolve) => {
    const check = () => (cache.has(101, null) ? resolve() : setTimeout(check, 10));
    check();
  });
  void store;
});

test('750 F01 快速切画师并发竞态下丢弃旧画师迟到响应，不覆盖新画师视图与锚点', async (t) => {
  const { setWaterfallView, getWaterfallUi } = await import('../../../src/web/shell/store.js');
  const { STRICT_MODE } = await import('../../../src/shared/display-prefs.js');
  const { viewQuery } = await import('../../../src/web/waterfall/request-query.js');
  const { createRefreshChannel } = await import('../../../src/web/waterfall/refresh-channel.js');
  setWaterfallView({ viewId: null, version: 0, page: 1, pageCount: 0 });
  t.after(() => {
    setWaterfallView({ viewId: null, version: 0, page: 1, pageCount: 0 });
  });

  const sfc = fs.readFileSync(path.join(ROOT, 'src/web/waterfall/WaterfallPage.vue'), 'utf8');
  const script = sfc
    .match(/<script>([\s\S]*?)<\/script>/)[1]
    .replace(/^import .*$/gm, '')
    .replace('export default', 'return');
  const persisted = [];
  const noop = () => {};
  const page = Function(
    'NextPage', 'WaterfallMasonry', 'ViewFilterControl', 'BlacklistModal', 'CardContextMenu', 'PreviewDialog', 'DpyAction', 'NewSiteBanner',
    'getWaterfallUi', 'getPanelUi', 'setWaterfallView', 'setWaterfallStrict', 'onColumnsChanged',
    'getNewSiteState', 'setNewSiteOnly', 'setNewSiteWatermark', 'ackNewSite', 'hasPendingNewSiteForScope', 'summarizeScopeNewSite',
    'onDownloadChanged', 'tokens', 'viewQuery', 'visibleAnchorWorkId', 'persistAnchor',
    'buildSequence', 'indexOfCard', 'downloadRequest', 'rotationOf', 'submitDownload',
    'createCoverScheduler', 'createDownloadStateSync', 'createPageNavigator', 'createRefreshChannel', 'revealWork',
    'STRICT_MODE',
    script,
  )(
    {}, {}, {}, {}, {}, {}, {}, {},
    getWaterfallUi, () => ({ viewingArtistId: null }), setWaterfallView, noop, () => noop,
    () => ({ active: false, watermark: null }), noop, noop, async () => ({}), () => false, () => null,
    () => noop,
    { waterfall: { cardRadiusPx: 4, cardBackground: '#111', actionButtonBackground: '#222', actionButtonText: '#fff' } },
    viewQuery, () => null, (items) => { persisted.push(items.map((x) => String(x.workId)).join(',')); },
    () => [], () => 0, () => ({}), () => 0, async () => ({ notice: '' }),
    () => ({ onViewport: noop }), () => async () => {}, () => ({ clearIntent: noop, consumeSeek: noop, loadMore: noop }),
    createRefreshChannel, async () => {},
    STRICT_MODE,
  );

  let currentArtist = 2;
  const pending = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (url) => new Promise((resolve, reject) => {
    pending.push({ url: String(url), resolve, reject });
  });
  t.after(() => { globalThis.fetch = realFetch; });

  const vm = {
    ...page.data(),
    _isDestroyed: false,
    $nextTick: () => {},
    nav: { clearIntent() {} },
    stateSync: async () => {},
    get wf() { return getWaterfallUi(); },
    get newSite() { return { active: false, watermark: null }; },
    get viewingArtistId() { return currentArtist; },
  };
  for (const [k, f] of Object.entries(page.methods)) vm[k] = f.bind(vm);

  // 1) loadView 竞态：先切画师 2（慢响应）再切画师 3（快响应）
  const p2 = vm.loadView();
  currentArtist = 3;
  const p3 = vm.loadView();
  assert.equal(pending.length, 2);

  pending[1].resolve(new Response(JSON.stringify({
    viewId: 'wf-3', version: 1, page: 1, pageCount: 1,
    items: [{ workId: 33, artistId: 3 }],
  }), { status: 200 }));
  await p3;

  pending[0].resolve(new Response(JSON.stringify({
    viewId: 'wf-2', version: 1, page: 1, pageCount: 1,
    items: [{ workId: 22, artistId: 2 }],
  }), { status: 200 }));
  await p2;

  assert.equal(getWaterfallUi().viewId, 'wf-3');
  assert.deepEqual(vm.items.map((x) => x.artistId), [3]);
  assert.deepEqual(persisted, ['33'], '旧画师迟到响应不得覆盖视图或回写旧锚点');

  // 2) refresh 竞态：旧画师视图在途 refresh 返回更高 version 或失败，已切到新视图时一律丢弃
  let refreshError = '';
  const channel = createRefreshChannel({
    view: getWaterfallUi,
    applyView: (p) => vm.applyView(p),
    clearSeekIntent() {},
    onReady() {},
    setError: (msg) => { refreshError = msg; },
    visibleAnchor: () => null,
    artistIdOf: () => currentArtist,
    viewTokenOf: () => vm.viewEpoch,
    fetchRefresh: () => new Promise((resolve, reject) => pending.push({ resolve, reject })),
  });
  const oldRefresh = channel.refresh();
  currentArtist = 4;
  const p4 = vm.loadView();
  pending.at(-1).resolve(new Response(JSON.stringify({
    viewId: 'wf-4', version: 1, page: 1, pageCount: 1,
    items: [{ workId: 44, artistId: 4 }],
  }), { status: 200 }));
  await p4;
  // 故意用更大 version=9 模拟旧视图服务端刚产出更新版本，仍因 viewId/epoch 不属当前视图而 superseded
  pending[2].resolve({
    viewId: 'wf-3', version: 9, page: 1, pageCount: 1,
    items: [{ workId: 33, artistId: 3 }],
  });
  assert.equal(await oldRefresh, 'superseded');
  assert.equal(getWaterfallUi().viewId, 'wf-4');
  assert.deepEqual(persisted, ['33', '44']);

  // 旧视图在途 refresh 失败同样不得污染当前新视图错误提示
  const oldFailRefresh = channel.refresh();
  currentArtist = 5;
  vm.viewEpoch += 1;
  setWaterfallView({ viewId: 'wf-5', version: 1, page: 1, pageCount: 1 });
  pending.at(-1).reject(new Error('old artist vanished'));
  assert.equal(await oldFailRefresh, 'superseded');
  assert.equal(refreshError, '');

  // 3) page-race：旧画师加载更多分页未返回前已切到新画师，迟到分页绝不混入新视图或回退 viewId
  const { createPageNavigator } = await import('../../../src/web/waterfall/page-navigation.js');
  let pageError = '';
  const nav = createPageNavigator({
    view: getWaterfallUi,
    pendingOf: () => vm.pendingPage,
    setPending: (v) => { vm.pendingPage = v; },
    isEmptyView: () => vm.items.length === 0,
    applyView: (p, opts) => vm.applyView(p, opts),
    setNotice() {},
    setError: (m) => { pageError = m; },
    scrollTop() {},
    viewTokenOf: () => vm.viewEpoch,
    fetchPage: () => new Promise((resolve, reject) => pending.push({ resolve, reject })),
  });
  vm.items = [{ workId: 1, artistId: 5 }];
  setWaterfallView({ viewId: 'wf-5', version: 1, page: 1, pageCount: 2 });
  const stalePage = nav.loadMore();
  currentArtist = 6;
  const p6 = vm.loadView();
  pending.at(-1).resolve(new Response(JSON.stringify({
    viewId: 'wf-6', version: 1, page: 1, pageCount: 1,
    items: [{ workId: 66, artistId: 6 }],
  }), { status: 200 }));
  await p6;
  pending.at(-2).resolve({
    viewId: 'wf-5', version: 1, page: 2, pageCount: 2,
    items: [{ workId: 2, artistId: 5 }],
  });
  await stalePage;
  assert.equal(getWaterfallUi().viewId, 'wf-6');
  assert.equal(getWaterfallUi().page, 1);
  assert.deepEqual(vm.items.map((x) => x.artistId), [6]);
  assert.equal(pageError, '');

  // 4) init-race：启动首屏未落定前切至新画师并就绪，过期启动请求 503 失败不得盖成 error 态
  vm.items = [];
  const initPromise = vm.init();
  await new Promise((r) => setTimeout(r, 0));
  // 模拟偏好取完进入首屏 loadView 并在途挂起，此时切到画师 7 并立即就绪
  pending.at(-2).resolve(new Response(JSON.stringify({ value: null }), { status: 200 }));
  pending.at(-1).resolve(new Response(JSON.stringify({ value: null }), { status: 200 }));
  await new Promise((r) => setTimeout(r, 0));
  const startupLoadIdx = pending.length - 1;
  currentArtist = 7;
  const p7 = vm.loadView();
  pending.at(-1).resolve(new Response(JSON.stringify({
    viewId: 'wf-7', version: 1, page: 1, pageCount: 1,
    items: [{ workId: 77, artistId: 7 }],
  }), { status: 200 }));
  await p7;
  assert.equal(vm.state, 'ready');
  pending[startupLoadIdx].resolve(new Response(null, { status: 503 }));
  await initPromise;
  assert.equal(vm.state, 'ready');
  assert.equal(vm.errorMessage, '');
  assert.deepEqual(vm.items.map((x) => x.artistId), [7]);

  // 5) init-columns：启动首屏在途期间切画师且旧首屏被代次丢弃时，实例列数偏好仍如实加载
  vm.columns = null;
  let columnGets = 0;
  globalThis.fetch = (url) => {
    if (String(url) === '/api/ui-prefs/waterfall_columns') {
      columnGets += 1;
      return Promise.resolve(new Response(JSON.stringify({ value: '12' }), { status: 200 }));
    }
    if (String(url).startsWith('/api/ui-prefs/')) {
      return Promise.resolve(new Response(JSON.stringify({ value: null }), { status: 200 }));
    }
    return new Promise((resolve, reject) => pending.push({ url: String(url), resolve, reject }));
  };
  const colInit = vm.init();
  await new Promise((r) => setTimeout(r, 0));
  const startupColIdx = pending.length - 1;
  currentArtist = 8;
  const p8 = vm.loadView();
  pending.at(-1).resolve(new Response(JSON.stringify({
    viewId: 'wf-8', version: 1, page: 1, pageCount: 1,
    items: [{ workId: 88, artistId: 8 }],
  }), { status: 200 }));
  await p8;
  pending[startupColIdx].resolve(new Response(JSON.stringify({
    viewId: 'wf-init-stale', version: 1, page: 1, pageCount: 1,
    items: [{ workId: 1, artistId: 1 }],
  }), { status: 200 }));
  await colInit;
  assert.equal(columnGets, 1);
  assert.equal(vm.columns, 12);
  assert.deepEqual(vm.items.map((x) => x.artistId), [8]);

  // 6) init-columns-save：启动列数 GET 尚未返回前保存新列数并触发重取，迟到旧响应(12)不得覆盖新值(20)
  vm.columns = null;
  let releaseStaleCol;
  let colFetchIdx = 0;
  globalThis.fetch = (url) => {
    if (String(url) === '/api/ui-prefs/waterfall_columns') {
      colFetchIdx += 1;
      if (colFetchIdx === 1) {
        return new Promise((resolve) => {
          releaseStaleCol = () => resolve(new Response(JSON.stringify({ value: '12' }), { status: 200 }));
        });
      }
      return Promise.resolve(new Response(JSON.stringify({ value: '20' }), { status: 200 }));
    }
    if (String(url).startsWith('/api/ui-prefs/')) {
      return Promise.resolve(new Response(JSON.stringify({ value: null }), { status: 200 }));
    }
    return Promise.resolve(new Response(JSON.stringify({
      viewId: 'wf-9', version: 1, page: 1, pageCount: 1,
      items: [{ workId: 99, artistId: 9 }],
    }), { status: 200 }));
  };
  const saveRaceInit = vm.init();
  await new Promise((r) => setTimeout(r, 0));
  await vm.fetchColumns();
  assert.equal(vm.columns, 20);
  releaseStaleCol();
  await saveRaceInit;
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(vm.columns, 20, '迟到的旧列数读取不得覆盖刚保存的新列数 20');
});
