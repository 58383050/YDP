// 首屏轻量装配（与桌面浏览器启动并行）：只装载首屏瀑布流与已缓存封面所需的轻量模块（零 sharp/undici），
// 产出权威领域实例供完整域装配直接复用，避免同一对象双份实例化与首屏事件循环阻塞。
import { createPanelReader } from './view-reader.js';
import path from 'node:path';
import { createHandler } from '../http.js';

const FAST_API_KEYS = new Set([
  'GET /api/health',
  'GET /api/platform/connection',
  'POST /api/perf/waterfall-ready',
  'POST /api/artists/:id/selection',
  'GET /api/ui-prefs/:key',
  'PUT /api/ui-prefs/:key',
  'GET /api/waterfall',
  'GET /api/waterfall/page',
  'GET /api/waterfall/tag-cn',
  'POST /api/waterfall/new-site/ack',
  'GET /api/cover/:workId',
  'POST /api/cover/schedule',
]);

export function isFastApiRequest(method, rawUrl) {
  const pathname = (rawUrl ?? '').split('?')[0];
  if (method === 'GET') {
    return pathname === '/api/health'
      || pathname === '/api/platform/connection'
      || pathname === '/api/artist-panel'
      || pathname === '/api/artist-panel/stream'
      || pathname === '/api/waterfall'
      || pathname === '/api/waterfall/page'
      || pathname === '/api/waterfall/tag-cn'
      || /^\/api\/ui-prefs\/[^/]+$/.test(pathname)
      || /^\/api\/cover\/[^/]+$/.test(pathname);
  }
  if (method === 'PUT') return pathname === '/api/ui-prefs/waterfall_anchor';
  if (method === 'POST') {
    return /^\/api\/artists\/[^/]+\/selection$/.test(pathname)
      || pathname === '/api/perf/waterfall-ready'
      || pathname === '/api/cover/schedule'
      || pathname === '/api/waterfall/new-site/ack';
  }
  return false;
}

export function attachStartupDispatch({
  server,
  config,
  boot,
  desktop,
  stream,
  clock,
  perfDiagnostics,
  lifetime,
  publishPanel,
  publishIdentity,
  createViewReader,
  loadDomainModules,
  onEnterRecovery,
  startFullServer,
}) {
  const staticHandle = createHandler({ routes: [], staticRoot: config.staticRoot, diagnostics: perfDiagnostics });
  let fastHandle = null;
  let activeHandle = null;
  let recoveryActive = false;
  let fastReady = null;
  const fullReady = Promise.withResolvers();
  const fullGenerator = Promise.withResolvers();
  let fullStarted = false;
  let warmupStarted = false;
  let firstCoverDone = !desktop;
  let firstPaintDone = !desktop;
  let warmupTimer = null;
  let fullTimer = null;
  let fullDeadline = Infinity;
  let verification = null;
  let projectView = null;

  const clearFullTimer = () => {
    clearTimeout(fullTimer);
    fullTimer = null;
    fullDeadline = Infinity;
  };

  const enterRecovery = () => {
    if (recoveryActive) return;
    recoveryActive = true;
    clearTimeout(warmupTimer);
    clearFullTimer();
    lifetime.abort();
    stream.close();
    const ready = import('../recovery/routes.js').then(({ createRecoveryRoutes }) => (
      activeHandle = createHandler({ routes: createRecoveryRoutes({ config, backupDir: boot.backupDir }), staticRoot: config.staticRoot })
    ));
    activeHandle = (req, res) => ready.then((h) => h(req, res));
    fullReady.resolve(ready);
    onEnterRecovery?.();
    try { boot.db.close(); } catch {}
    console.error('R275 database check failed. Reload to recover.');
  };

  const scheduleFullWiring = (delayMs) => {
    if (fullStarted || recoveryActive) return;
    if ((firstCoverDone && firstPaintDone) || delayMs <= 0) return beginFullWiring();
    const deadline = Date.now() + delayMs;
    if (fullTimer && deadline >= fullDeadline) return;
    clearFullTimer();
    fullDeadline = deadline;
    fullTimer = setTimeout(() => { clearFullTimer(); beginFullWiring(); }, delayMs);
  };

  const startWarmup = () => {
    if (warmupStarted || recoveryActive) return;
    warmupStarted = true;
    clearTimeout(warmupTimer);
    projectView = createViewReader(config, lifetime.signal);
    verification = boot.verified ? boot.startVerification() : null;
    verification?.then((ok) => {
      if (!ok && !lifetime.signal.aborted) enterRecovery();
    }).catch((error) => {
      console.error('Database check failed', error);
    });
    fastReady = createFastShell({
      config, db: boot.db, stream, clock, projectView, perfDiagnostics, publishPanel, publishIdentity,
      signal: lifetime.signal,
      awaitFullGenerator: () => { beginFullWiring(); return fullGenerator.promise; },
    }).then((shell) => {
      fastHandle = shell.fastHandle;
      return shell;
    });
    fastReady.catch((error) => {
      if (recoveryActive) return;
      console.error(error);
      process.exitCode = 1;
    });
  };

  const beginFullWiring = () => {
    if (fullStarted || recoveryActive) return;
    clearFullTimer();
    startWarmup();
    fullStarted = true;
    Promise.all([fastReady, loadDomainModules()])
      .then(([{ core }, mods]) => {
        if (recoveryActive) return activeHandle;
        return startFullServer({
          core, mods, verification, enterRecovery,
          onCoverGenerator(gen) { fullGenerator.resolve(gen); },
        });
      })
      .then((handle) => {
        if (!recoveryActive) activeHandle = handle;
        fullReady.resolve(activeHandle);
      })
      .catch((error) => {
        if (recoveryActive) return;
        fullGenerator.reject(error);
        fullReady.reject(error);
        console.error(error);
        process.exitCode = 1;
      });
  };

  const dispatch = (req, res) => {
    if (activeHandle) return activeHandle(req, res);
    if (!req.url?.startsWith('/api/')) {
      if (!warmupStarted && (req.url === '/' || req.url?.startsWith('/assets/'))) {
        res.once('finish', () => setImmediate(startWarmup));
      }
      return staticHandle(req, res);
    }
    startWarmup();
    if (isFastApiRequest(req.method, req.url)) {
      if (!firstCoverDone && req.method === 'GET' && /^\/api\/cover\/[^/]+/.test(req.url)) {
        res.once('finish', () => {
          firstCoverDone = true;
          if (firstPaintDone) setImmediate(beginFullWiring);
          else scheduleFullWiring(500);
        });
      } else if (!firstPaintDone && req.method === 'POST' && req.url === '/api/perf/waterfall-ready') {
        res.once('finish', () => {
          firstPaintDone = true;
          if (firstCoverDone) setImmediate(beginFullWiring);
          else scheduleFullWiring(500);
        });
      }
      if (fastHandle) return fastHandle(req, res);
      return fastReady.then(({ fastHandle: h }) => (activeHandle ? activeHandle(req, res) : h(req, res)), () => {
        if (!res.headersSent) res.writeHead(500).end();
      });
    }
    const deferrable = desktop && !(firstCoverDone && firstPaintDone)
      && (req.method === 'GET' || req.url === '/api/waterfall/download-states');
    if (deferrable) scheduleFullWiring(1500);
    else beginFullWiring();
    return fullReady.promise.then((h) => {
      if (req.destroyed || res.destroyed || res.writableEnded) return;
      return (activeHandle ?? h)(req, res);
    }, () => {
      if (!res.headersSent && !res.destroyed) res.writeHead(500).end();
    });
  };

  server.on('request', dispatch);
  server.once('close', () => {
    clearTimeout(warmupTimer);
    clearFullTimer();
    lifetime.abort();
    perfDiagnostics.close().catch(() => {});
  });

  return {
    onFrameReady() {
      if (firstPaintDone) return;
      firstPaintDone = true;
      if (firstCoverDone) setImmediate(beginFullWiring);
      else scheduleFullWiring(500);
    },
    onListening() {
      if (desktop) {
        warmupTimer = setTimeout(startWarmup, 50);
        scheduleFullWiring(4000);
      } else {
        beginFullWiring();
      }
    },
  };
}

export async function createFastShell({
  config,
  db,
  stream,
  clock,
  projectView,
  perfDiagnostics,
  publishPanel,
  publishIdentity,
  signal,
  awaitFullGenerator,
}) {
  const [
    { createIdentityRepository },
    { createLibraryRepository },
    { readRotationAngle },
    { createCrawlRepository },
    { createAttributionRepository },
    { createAdapterRegistry },
    { createDpyFoundation },
    { createSimilarityStores },
    { createWaterfallDomain },
    { createWaterfallRoutes },
    { createUiPrefRoutes },
    { createCoverCache },
    { createCoverRoutes },
    { createConnectionState },
    { createIdentityRoutes },
    { createPanelRoutes },
  ] = await Promise.all([
    import('../identity/repository.js'),
    import('../library/repository.js'),
    import('../library/rotations.js'),
    import('../crawl/repository.js'),
    import('../attribution/repository.js'),
    import('../platform/adapters/registry.js'),
    import('./dpy.js'),
    import('../similarity/repository.js'),
    import('../waterfall/domain.js'),
    import('../waterfall/routes.js'),
    import('../crawl/ui-pref-routes.js'),
    import('../cover/cache.js'),
    import('../cover/routes.js'),
    import('../platform/connection-state.js'),
    import('../identity/routes.js'),
    import('../artist-panel/routes.js'),
  ]);

  const hooks = { onAccountAdded: null, onFetchScopeAdded: null };
  let similarityRead = createSimilarityStores(db, { clock }).ports.read;
  const repo = createIdentityRepository(db, {
    onAccountAdded: (fact) => hooks.onAccountAdded?.(fact),
    onFetchScopeAdded: (id) => hooks.onFetchScopeAdded?.(id),
  });
  const attributionRepo = createAttributionRepository(db);
  const crawlRepo = createCrawlRepository(db);
  const libraryRepo = createLibraryRepository(db);
  const libraryRoot = () => libraryRepo.getConfig()?.libraryRoot ?? config.libraryRoot;
  const adapterRegistry = createAdapterRegistry(db);
  let waterfallDomain;
  const dpyFoundation = createDpyFoundation({
    db,
    identityRepo: repo,
    pagesOf: (query) => waterfallDomain.pageDates.pagesOf(query),
    postedAtOf: (workId) => waterfallDomain.postedAt.postedAtOf(workId),
    accountBoundaryOf: null,
    clock,
  });
  waterfallDomain = createWaterfallDomain({
    projectView,
    db,
    identityRepo: repo,
    crawlRepo,
    libraryRepo,
    adapterRegistry,
    similarityRead: () => similarityRead,
    markers: dpyFoundation.repository.listMarkers,
    rotAngleOf: (relPath) => readRotationAngle(path.join(libraryRoot(), relPath)),
    attributionRepo,
    clock,
  });
  const coverCache = createCoverCache({ dataDir: config.dataDir });

  // 缓存命中直接回盘，避免未命中前加载 sharp；仅缓存未命中或排程补算时衔接完整生成器。
  const fastGenerator = {
    async getCover({ workId, pageKey = null, variant = 'sample' }) {
      const hit = await coverCache.read(workId, pageKey, variant);
      if (hit) return hit;
      const full = await awaitFullGenerator();
      return full.getCover({ workId, pageKey, variant });
    },
    schedule() {
      return { scheduled: 0 };
    },
    purgeArtist(artistId) {
      coverCache.purgeArtist(artistId);
    },
  };

  const panelReader = createPanelReader(config.dbFile, signal);
  const panelRoutes = createPanelRoutes({
    stream, platformBaseUrl: config.platformBaseUrl,
    readPanel: args => panelReader.list({ ...args, libraryRoot: config.libraryRoot }),
  });
  const connection = createConnectionState();
  const keepFast = (routes) => routes.filter((r) => FAST_API_KEYS.has(`${r.method} ${r.path}`));
  const routes = [
    { method: 'GET', path: '/api/health', handler: () => ({ status: 'ok' }) },
    { method: 'GET', path: '/api/platform/connection', handler: () => connection.ping() },
    {
      method: 'POST',
      path: '/api/perf/waterfall-ready',
      handler() {
        perfDiagnostics?.desktop('frame');
        return { ok: true };
      },
    },
    ...panelRoutes,
    ...keepFast(createIdentityRoutes({ repo, publish: publishIdentity })),
    ...keepFast(createUiPrefRoutes({ db })),
    ...keepFast(createWaterfallRoutes({ domain: waterfallDomain, reveal: null, publishPanel })),
    ...keepFast(createCoverRoutes({
      generator: fastGenerator,
      viewItemsOf: waterfallDomain.view.itemsOf,
      cache: coverCache,
      publishedPage: waterfallDomain.repository.previewFacts,
    })),
  ];

  const fastHandle = createHandler({ routes, staticRoot: config.staticRoot, diagnostics: perfDiagnostics });
  return {
    fastHandle,
    core: {
      panelReader,
      panelRoutes,
      repo,
      attributionRepo,
      crawlRepo,
      libraryRepo,
      adapterRegistry,
      dpyFoundation,
      waterfallDomain,
      coverCache,
      bindIdentityHooks(next) {
        hooks.onAccountAdded = next.onAccountAdded;
        hooks.onFetchScopeAdded = next.onFetchScopeAdded;
      },
      setSimilarityRead(read) {
        similarityRead = read;
      },
    },
  };
}
