import { trackForeground } from './wiring/foreground.js';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { backend } from './backend/index.js';
import http from 'node:http';
import path from 'node:path';
import { loadConfig } from './config.js';
import { bootstrapDatabase } from './db-bootstrap.js';
import { createHandler } from './http.js';
import { createEventStream, PANEL_CHANGED, REVIEW_CHANGED, CRAWL_CHANGED, WATERFALL_CHANGED, DOWNLOAD_CHANGED, COVER_READY, IDENTITY_CHANGED, NOTIFICATIONS_CHANGED } from './artist-panel/stream.js';
import { admitJxlDecoder } from './image/jxl-decoder.js';
import { createPerformanceDiagnostics } from './perf/diagnostics.js';
import { createViewReader } from './wiring/view-reader.js';
import { attachStartupDispatch } from './wiring/fast-shell.js';
import { loadDomainModules } from './wiring/domain-modules.js';

// 启动阶段并行拉起 DB 引导与 JXL 解码准入，就绪后立即监听首屏入口。
const startupConfig = loadConfig();
const desktop = process.argv.includes('--desktop');
const startupJxl = admitJxlDecoder();
// Import and probe alongside the launcher's asset check. No database changes before approval.
if (process.argv.includes('--await-assets')) {
  const [assets] = await once(process, 'message');
  process.env.R275_BUILD_ACTION = assets.action;
  process.env.R275_BUILD_CLOCK = assets.clock;
}
const { Listener } = backend();
const startupBoot = bootstrapDatabase({ config: startupConfig, desktop });

export const listeningUrl = await start(startupConfig);

async function listen(server, config) {
  const pipe = `\\\\.\\pipe\\r275-${randomUUID()}`;
  server.listen(pipe);
  await once(server, 'listening');
  const listener = new Listener(config.port, pipe);
  server.once('close', () => listener.stop());
  return listener;
}

function announce(config, listener) {
  const url = `http://${config.host}:${listener.port}/`;
  console.log(`R275 访问地址: ${url}`);
  process.send?.(url);
  return url;
}

async function start(config) {
  const [boot, jxl] = await Promise.all([startupBoot, startupJxl]);
  if (boot.mode === 'recovery' || (!jxl.available && boot.verified && !await boot.startVerification())) {
    boot.db?.close();
    const { createRecoveryServer } = await import('./recovery/server.js');
    const listener = await listen(createRecoveryServer({ config, backupDir: boot.backupDir }), config);
    console.log(`R275 恢复模式访问地址: http://${config.host}:${listener.port}/`);
    return announce(config, listener);
  }
  if (!jxl.available) {
    console.error(`JXL_DECODER_UNAVAILABLE command=${jxl.command} reason=${jxl.reason}`);
    process.exit(1);
  }
  const server = http.createServer();
  const perfDiagnostics = createPerformanceDiagnostics({ dataDir: config.dataDir });
  const lifetime = new AbortController();
  const stream = createEventStream();
  const clock = () => Date.now();
  const publishPanel = (d) => stream.publish(PANEL_CHANGED, d);
  const publishIdentity = (d) => stream.publish(IDENTITY_CHANGED, d);
  const startup = attachStartupDispatch({
    server, config, boot, desktop, stream, clock, perfDiagnostics, lifetime, publishPanel, publishIdentity,
    createViewReader, loadDomainModules,
    startFullServer: (args) => startServer(config, boot, {
      close() { listener.stop(); server.close(); },
      drain() { listener.drain(); },
    }, {
      ...args, publishIdentity, yieldBackground, stream, clock, perfDiagnostics, lifetime,
    }),
  });
  const listener = await listen(server, config);
  const yieldBackground = trackForeground(listener);
  const url = announce(config, listener);
  perfDiagnostics.desktop('listening');
  startup.onListening();
  return url;
}

async function startServer(
  config,
  { db, verified, checkpoint },
  server,
  { core, mods, publishIdentity, yieldBackground, stream, clock, perfDiagnostics, lifetime, verification, enterRecovery, onCoverGenerator },
) {
  const {
    createAccountHealthWiring, createSocietyServices, indexStoredCircles, createBacklinkIndex,
    createLibraryServices, createMigrationWiring, createReviewServices,
    createAiGate, buildRepairPlan, createSiteNetwork, setRecoveryConsumer,
    createPortQualifier, createFactJournal, createCacheGovernor, createStartupRefresh,
    createBackfill, createRecordFetcher, createVersions, createAuthorization,
    createRounds, createScheduler, createRescanQueue,
    createPortObserver, createCrawlStartup, createSimilarityDomain,
    createCrawlEngineWiring, createDetailReader, restoreCircleIndex,
    createLogWiring, platformFactsFile, createMiscSearchDomain,
    createDownloadWiring, createBackupWiring, createImportWiring, createCoverConnection,
    activeAccountsOf, createPendingArbitrationQueue, createCreditImport, createRoutes,
  } = mods;
  const { repo, attributionRepo, crawlRepo, adapterRegistry, dpyFoundation, waterfallDomain, coverCache } = core;
  const factJournal = createFactJournal({ file: platformFactsFile(config.dataDir) });

  let authorization;
  core.bindIdentityHooks({
    onAccountAdded: (fact) => authorization.onArtistAccountBound(fact),
    onFetchScopeAdded: (id) => Promise.resolve(id).then(crawlStartup.enroll).catch(console.error),
  });
  const societies = createSocietyServices(repo);
  let library = null;
  const pub = (ev) => (d) => stream.publish(ev, d);
  const publishReview = pub(REVIEW_CHANGED);
  const publishCrawl = pub(CRAWL_CHANGED);
  const publishPanel = pub(PANEL_CHANGED);
  const publishWaterfall = pub(WATERFALL_CHANGED);
  const health = createAccountHealthWiring({
    db,
    clock,
    publish: (detail) => publishPanel(detail),
    platformBaseUrl: config.platformBaseUrl,
    repo,
  });

  if (!verified) {
    indexStoredCircles(db, societies.onTags);
  }

  const review = createReviewServices({
    attributionRepo,
    identityRepo: repo,
    publish: publishReview,
    buildRepairPlan,
    getLibraryRoot: () => library.pathConfig.root(),
  });
  const ai = createAiGate({ attributionRepo, applyDecision: review.applyDecision, publish: publishReview });

  const EXIT_ECHO_URL = 'https://api.ipify.org';
  const { platformRepo, platformClient, galleryAccounts, platformLogin, platformPool, sitePorts, preferNodes, nodeExitStore, readNode } = createSiteNetwork({
    db, config, echoUrl: EXIT_ECHO_URL, journal: factJournal, publish: publishLoginFact,
    recorder: task => portObserver.taskRecorder(task),
    qualify: (...args) => authorization.qualifyPixivPorts(...args), resume: () => startupRefresh.resumePending(),
    wake() {
      publishCrawl({ kind: 'site-ports' });
      crawlWiring.runTasks().catch(console.error);
    },
  });

  const cacheGovernor = createCacheGovernor({ db, dataDir: config.dataDir });
  const pendingArbitration = createPendingArbitrationQueue({
    file: path.join(config.dataDir, 'pending-arbitration.jsonl'),
  });

  const platformBackfill = createBackfill(db, { onTags: societies.onTags, recordPageFacts: ({ workId, source }) => crawlRepo.recordPageFactForWork({ workId, source, kind: 'page_facts_known', ts: clock() }) });

  let portObserver = null;
  const observeSeam = {
    taskRecorder: (task) => portObserver.taskRecorder(task),
  };

  const recordFetcher = createRecordFetcher({ clients: platformClient, pool: platformPool, observe: observeSeam, sitePorts });

  const portQualifier = createPortQualifier({
    pool: platformPool,
    verifySession: platformLogin.verifySession,
    observeExit: (port) => portObserver.observeExits(port),
  });

  authorization = createAuthorization({
    candidates: sitePorts.pixiv,
    db,
    login: platformLogin,
    journal: factJournal,
    records: recordFetcher,
    backfill: platformBackfill,
    ports: portQualifier,
  });

  const startupRefresh = createStartupRefresh({
    db,
    login: platformLogin,
    authorization: authorization.pixivAuthorization,
    clients: platformClient,
    pool: platformPool,
    governor: cacheGovernor,
    backfill: platformBackfill,
    records: recordFetcher,
    publish: publishLoginFact,
    journal: factJournal,
    observe: observeSeam, // B04 §3.3 可选观测回调接缝（不改判定与退避分支，§14.1）
  });

  let awaitingCheck = Boolean(verified);
  const backgroundPaused = () => awaitingCheck || importDomain.isImportPending();
  library = createLibraryServices({
    yieldBackground,
    db,
    identityRepo: repo,
    config,
    attributionRepo,
    repairApproval: review.repairApproval,
    download: { abortForArtist: (artistId) => download.abortForArtist(artistId), redownload: (args) => download.redownload(args) },
    crawl: { abortForArtist: (artistId) => crawlWiring.engine.abortForArtist(artistId) },
  });
  const importDomain = createImportWiring({
    db, dataDir: config.dataDir, pathConfig: library.pathConfig, clock,
    isBusy: () => crawlRepo.hasRunningWork(),
    resume: () => crawlWiring.runTasks().catch(console.error),
    onImported: () => library.presence.verifyPresence(),
  });
  const migration = createMigrationWiring({ dataDir: config.dataDir, library, importDomain, publishPanel });
  const discoverArtist = artistId => import('./wiring/startup-identity.js')
    .then(({ discoverPendingArtists }) => discoverPendingArtists({
      records: recordFetcher, artistId, identityRepo: repo, libraryRepo: library.repo, clientFor: platformClient,
      pool: platformPool, portObserver, pixivAuthorization: authorization.pixivAuthorization, publish: publishIdentity,
    })).catch(console.error);
  const credits = createCreditImport({ db, repo, library, clientFor: platformClient,
    assignOwner: review.assignSplitOwner, discoverArtist, publish: publishIdentity });
  const download = createDownloadWiring({
    creditOwner: credits.creditOwner,
    isImportPending: () => awaitingCheck || migration.isSaveHeld(),
    registerImportActivity: migration.registerSaver,
    db,
    dataDir: config.dataDir,
    library,
    identityRepo: repo,
    waterfallOf: () => waterfallDomain.repository,
    clients: platformClient,
    clock,
    pool: platformPool,
    attributionRepo,
    publish: (detail) => stream.publish(DOWNLOAD_CHANGED, detail),
  });


  const crawlVersions = createVersions(db);
  const crawlScheduler = createScheduler({
    repository: crawlRepo,
    isSelected: (artistId) => repo.isSelected(artistId),
    selectionSnapshot: () => new Set(repo.listSelection()),
    clock,
  });
  const crawlQueue = createRescanQueue({ repository: crawlRepo, clock });

  const coverConnection = createCoverConnection();
  const similarityDomain = createSimilarityDomain({
    isImportPending: backgroundPaused,
    registerImportActivity: importDomain.registerWorker,
    db,
    crawlRepo,
    waterfallFoundation: {
      repository: waterfallDomain.repository,
      orderProjection: waterfallDomain.orderProjection,
    },
    identityRepo: repo,
    coverProvider: coverConnection.provider,
    publish: publishWaterfall,
    clock,
  });
  core.setSimilarityRead(similarityDomain.read);
  const miscSearchDomain = createMiscSearchDomain({ db, identityRepo: repo, clock });
  const crawlRounds = createRounds({
    repository: crawlRepo,
    clock,
    listVersions: crawlVersions.listByWork,
    onRoundClosed: (roundId) => similarityDomain.drive.onRoundClosed(roundId),
  });

  portObserver = createPortObserver({
    sitePorts,
    repository: crawlRepo,
    pool: platformPool,
    clock,
    echoUrl: EXIT_ECHO_URL,
    readNode,
    nodeExitStore,
    preferNodes,
    publish: publishCrawl,
    isolationAccountUid: authorization.isolationAccountUid,
    cacheStats: cacheGovernor.stats,
    coverStats: coverConnection.queueStats,
  });

  const { logJournal, logQuery, logDiagnostics } = createLogWiring({
    db, clock, crawlRepo, identityRepo: repo,
  });
  const backupDomain = createBackupWiring({
    yieldBackground,
    publish: (detail) => stream.publish(NOTIFICATIONS_CHANGED, detail),
    db,
    dataDir: config.dataDir,
    pathConfig: library.pathConfig,
    logJournal,
    clock,
    isBackendBusy: () => download.panel().running.some((item) => item.status === 'running'),
  });
  const crawlStartup = createCrawlStartup({
    rounds: crawlRounds,
    identityRepo: repo,
    scheduler: crawlScheduler,
    queue: crawlQueue,
    publish: publishCrawl,
    wake: () => crawlWiring.runTasks().catch(console.error),
  });

  setRecoveryConsumer((event) => factJournal.append({ type: 'recovery_event', ...event }));

  function publishLoginFact(detail) {
    factJournal.append(detail);
  }

  const crawlWiring = createCrawlEngineWiring({
    onTags: societies.onTags,
    publishPanel,
    publishCrawl,
    publishWaterfall,
    coverProvider: coverConnection.provider,
    similarity: similarityDomain.drive.admit,
    onArtistProgress: similarityDomain.drive.onArtistProgress,
    isImportPending: backgroundPaused,
    db,
    crawlRepo,
    crawlRounds,
    crawlScheduler,
    crawlQueue,
    clock,
    accountRecordsOf: recordFetcher.fetchAccountRecords,
    authorizationOf: authorization.readyPixivAuthorization,
    pixivCapacity: () => platformPool.detailPorts({ capacity: false }).length,
    siteCapacity: sitePorts.capacity,
    accountsOf: activeAccountsOf(repo, platformClient.isActive),
    perfDiagnostics,
  });

  const services = {
    admittedPreviewFacts: createDetailReader(config, lifetime.signal),
    panelReader: core.panelReader,
    panelRoutes: core.panelRoutes,
    importDomain,
    coverConnection,
    coverCache,
    onCoverGenerator,
    dataDir: config.dataDir,
    repo,
    publishPanel,
    publishCover(detail) {
      crawlWiring.onCoverReady(detail);
      if (!detail.unavailable) stream.publish(COVER_READY, detail);
    },
    publishIdentity,
    discoverArtist,
    publishNotifications: (detail) => stream.publish(NOTIFICATIONS_CHANGED, detail),
    library,
    health,
    stream,
    societies,
    logJournal,
    logQuery,
    logDiagnostics,
    crawlQueue: crawlWiring.rescanQueue,
    sitePorts,
    portObserver,
    crawlRepo,
    crawlVersions,
    db,
    clock,
    review,
    ai,
    identifyBaseUrl: config.platformBaseUrl,
    platformRepo,
    galleryAccounts,
    platformLogin,
    accountsReady: platformLogin.restorePlatformSessions().catch((err) => console.error('account restore failed', err)),
    platformPool,
    platformClient,
    dpyComputation: dpyFoundation.computation,
    dpyRepository: dpyFoundation.repository,
    waterfallDomain,
    similarityDrive: similarityDomain.drive,
    miscSearch: miscSearchDomain,
    download,
    backupDomain,
    migration,
    pendingArbitration,
    adapterRegistry,
    perfDiagnostics,
  };
  const routes = createRoutes(services, {
    getServer: () => server,
    getInflight: () => handle.inflight(),
  });
  const handle = createHandler({ routes, staticRoot: config.staticRoot, diagnostics: perfDiagnostics });
  sitePorts.restore(lifetime.signal);
  const preparePorts = startOnce(authorization.prepareStartupPorts);
  const startJobs = () => import('./wiring/startup-jobs.js')
    .then(({ startStartupJobs }) => startStartupJobs({
      yieldBackground,
      splitLocal: credits.splitLocal,
      detachLocal: credits.detachLocal,
      records: recordFetcher,
      signal: lifetime.signal,
      db,
      library,
      migration,
      download,
      backupDomain,
      cacheGovernor,
      startupRefresh,
      identityRepo: repo,
      attributionRepo,
      platformClient,
      platformPool,
      publishPanel,
      publishIdentity,
      authorization: { prepareStartupPorts: preparePorts, pixivAuthorization: authorization.pixivAuthorization },
      portObserver,
      crawlStartup,
      crawlWiring,
      dpyFoundation,
      similarityDomain,
      health,
      perfDiagnostics,
    })).catch(console.error);
  if (verified) {
    preparePorts(portObserver.observeExits, lifetime.signal, () => {
      if (crawlWiring.engine.hasPortWaiters()) crawlWiring.runTasks().catch(console.error);
    }).catch(console.error);
    const checked = verification.then(async ok => {
      if (lifetime.signal.aborted) return false;
      if (!ok) {
        enterRecovery();
        return false;
      }
      await createBacklinkIndex(db).warm(lifetime.signal, yieldBackground);
      await crawlRepo.warmPairReceipts(lifetime.signal, yieldBackground);
      if (lifetime.signal.aborted) return false;
      awaitingCheck = false;
      restoreCircleIndex(db, societies.onTags, lifetime.signal, yieldBackground)
        .then(() => {
          if (!lifetime.signal.aborted) publishPanel({ reason: 'startup' });
        })
        .finally(() => {
          if (!lifetime.signal.aborted) db.exec(`PRAGMA wal_autocheckpoint = ${checkpoint}`);
        })
        .catch(error => console.error('Startup history failed', error));
      return true;
    }).catch(error => {
      console.error('Database check failed', error);
      return false;
    });
    checked.then(ok => { if (ok) startJobs(); });
    return handle;
  }
  startJobs();
  return handle;
}

function startOnce(start) {
  let started = false;
  let result;
  return (...args) => {
    if (!started) {
      result = start(...args);
      started = true;
    }
    return result;
  };
}
