import { once } from 'node:events';
import { Worker } from 'node:worker_threads';
import { createRecoveryRoutes } from './recovery/routes.js';
import http from 'node:http';
import path from 'node:path';
import { loadConfig } from './config.js';
import { bootstrapDatabase } from './db-bootstrap.js';
import { startRecoveryServer } from './recovery/server.js';
import { createHandler } from './http.js';
import { createEventStream, PANEL_CHANGED, REVIEW_CHANGED, CRAWL_CHANGED, WATERFALL_CHANGED, DOWNLOAD_CHANGED, COVER_READY, IDENTITY_CHANGED, NOTIFICATIONS_CHANGED } from './artist-panel/stream.js';
import { admitJxlDecoder } from './image/jxl-decoder.js';
import { createPerformanceDiagnostics } from './perf/diagnostics.js';

// Yield between synchronous module graphs.
import { setImmediate as nextTurn } from 'node:timers/promises';
const { createLibraryRepository } = await import('./library/repository.js');
const { readRotationAngle } = await import('./library/rotations.js');
await nextTurn();
const { createIdentityRepository } = await import('./identity/repository.js');
await nextTurn();
const { createAccountHealthWiring } = await import('./wiring/account-health.js');
const { createSocietyServices } = await import('./identity/societies.js');
const { indexStoredCircles } = await import('./platform/works/metadata.js');
const { createBacklinkIndex } = await import('./platform/works/backlink-index.js');
await nextTurn();
const { createLibraryServices } = await import('./library/routes.js');
const { createMigrationWiring } = await import('./wiring/migration-domain.js');
const { createAttributionRepository } = await import('./attribution/repository.js');
const { createReviewServices } = await import('./attribution/review.js');
const { createAiGate } = await import('./attribution/ai-proposals.js');
const { buildRepairPlan } = await import('./library/repair.js');
await nextTurn();
const { createSiteNetwork } = await import('./wiring/site-network.js');
const { setRecoveryConsumer } = await import('./platform/sessions.js');
const { createPortQualifier } = await import('./platform/port-qualification.js');
const { createFactJournal } = await import('./platform/fact-journal.js');
const { createCacheGovernor } = await import('./platform/cache-governor.js');
const { createStartupRefresh } = await import('./platform/refresh.js');
const { createBackfill } = await import('./platform/works/backfill.js');
const { createRecordFetcher } = await import('./platform/works/record-fetcher.js');
const { createVersions } = await import('./platform/works/versions.js');
const { createAuthorization } = await import('./platform/authorization.js');
await nextTurn();
const { createCrawlRepository } = await import('./crawl/repository.js');
const { createRounds } = await import('./crawl/rounds.js');
const { createScheduler } = await import('./crawl/scheduler.js');
const { createRescanQueue } = await import('./crawl/queue.js');
const { createPortObserver } = await import('./crawl/port-observer.js');
const { createClashNodeReader } = await import('./platform/clash-node.js');
const { createCrawlStartup } = await import('./crawl/startup.js');
const { createDpyFoundation } = await import('./wiring/dpy.js');
await nextTurn();
const { createSimilarityDomain } = await import('./wiring/similarity.js');
const { createCrawlEngineWiring } = await import('./wiring/crawl-engine.js');
const { createViewReader, createPanelReader } = await import('./wiring/view-reader.js');
await nextTurn();
const { createWaterfallDomain } = await import('./waterfall/domain.js');
const { createAdapterRegistry } = await import('./platform/adapters/registry.js');
const { createLogWiring } = await import('./wiring/log-domain.js');
const { platformFactsFile } = await import('./wiring/login-facts.js');
const { createMiscSearchDomain } = await import('./wiring/misc-search.js');
await nextTurn();
const { createDownloadWiring } = await import('./wiring/download-domain.js');
const { createBackupWiring } = await import('./wiring/backup-domain.js');
const { createImportWiring } = await import('./wiring/import-domain.js');
const { createCoverConnection } = await import('./cover/similarity-provider.js');
const { activeAccountsOf } = await import('./wiring/platform-clients.js');
const { createPendingArbitrationQueue } = await import('./arbitration/pending-queue.js');
await nextTurn();
const { startStartupJobs } = await import('./wiring/startup-jobs.js');
const { discoverPendingArtists } = await import('./wiring/startup-identity.js');
const { createCreditImport } = await import('./identity/credit-import.js');
await nextTurn();
const { createRoutes } = await import('./http/routes.js');

await nextTurn();
await start(loadConfig());

function announce(server) {
  server.once('listening', () => {
    const { address, port } = server.address();
    const url = `http://${address}:${port}/`;
    console.log(`R275 访问地址: ${url}`);
    process.send?.(url);
  });
}

async function start(config) {
  const [boot, jxl] = await Promise.all([
    bootstrapDatabase({ config, desktop: process.argv.includes('--desktop') }),
    admitJxlDecoder(),
  ]);
  if (boot.mode === 'recovery' || (!jxl.available && boot.verified && !await boot.startVerification())) {
    boot.db?.close();
    announce(startRecoveryServer({ config, backupDir: boot.backupDir }));
    return;
  }
  if (!jxl.available) {
    console.error(`JXL_DECODER_UNAVAILABLE command=${jxl.command} reason=${jxl.reason}`);
    process.exit(1);
  }
  const server = http.createServer();
  try {
    await startServer(config, boot, server);
  } catch (error) {
    if (!boot.verified || server.listening) throw error;
    if (!await boot.startVerification()) {
      boot.db.close();
      announce(startRecoveryServer({ config, backupDir: boot.backupDir }));
      return;
    }
    throw error;
  }
}

async function startServer(config, { db, verified, startVerification, backupDir, checkpoint }, server) {
  const factJournal = createFactJournal({ file: platformFactsFile(config.dataDir) });
  const lifetime = new AbortController();
  const perfDiagnostics = createPerformanceDiagnostics({ dataDir: config.dataDir });

  let authorization;
  const repo = createIdentityRepository(db, {
    onAccountAdded: (fact) => authorization.onArtistAccountBound(fact),
    onFetchScopeAdded: (id) => Promise.resolve(id).then(crawlStartup.enroll).catch(console.error),
  });
  const societies = createSocietyServices(repo);
  let library = null;
  const stream = createEventStream();
  const clock = () => Date.now();
  const publishReview = (detail) => stream.publish(REVIEW_CHANGED, detail);
  const publishCrawl = (detail) => stream.publish(CRAWL_CHANGED, detail);
  const publishPanel = (detail) => stream.publish(PANEL_CHANGED, detail);
  const publishIdentity = (detail) => stream.publish(IDENTITY_CHANGED, detail);
  const health = createAccountHealthWiring({
    db,
    clock,
    publish: (detail) => publishPanel(detail),
    platformBaseUrl: config.platformBaseUrl,
    repo,
  });

  const attributionRepo = createAttributionRepository(db);
  const crawlRepo = createCrawlRepository(db);
  const libraryRepo = createLibraryRepository(db);
  const libraryRoot = () => libraryRepo.getConfig()?.libraryRoot ?? config.libraryRoot;
  let similarityRead;
  const dpyFoundation = createDpyFoundation({
    db,
    identityRepo: repo,
    pagesOf: (query) => waterfallDomain.pageDates.pagesOf(query),
    postedAtOf: (workId) => waterfallDomain.postedAt.postedAtOf(workId),
    accountBoundaryOf: null,
    clock,
  });
  const adapterRegistry = createAdapterRegistry(db);
  const waterfallDomain = createWaterfallDomain({
    projectView: createViewReader(config, lifetime.signal),
    db,
    identityRepo: repo,
    crawlRepo,
    libraryRepo,
    adapterRegistry,
    similarityRead: () => similarityRead,
    markers: dpyFoundation.repository.listMarkers,
    rotAngleOf: relPath => readRotationAngle(path.join(libraryRoot(), relPath)),
    attributionRepo,
    clock,
  });

  const history = verified && Promise.withResolvers();
  const boundary = crawlRepo.observationBoundary();
  if (!history) {
    crawlRepo.interruptPendingRequests(boundary);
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
  const { platformRepo, platformClient, galleryAccounts, platformLogin, platformPool, sitePorts, preferNodes } = createSiteNetwork({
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
  const discoverArtist = artistId => discoverPendingArtists({
    records: recordFetcher, artistId, identityRepo: repo, libraryRepo: library.repo, clientFor: platformClient,
    pool: platformPool, pixivAuthorization: authorization.pixivAuthorization, publish: publishIdentity,
  }).catch(console.error);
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
    publish: (detail) => stream.publish(WATERFALL_CHANGED, detail),
    clock,
  });
  similarityRead = similarityDomain.read;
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
    priorRun: history?.promise,
    pool: platformPool,
    clock,
    echoUrl: EXIT_ECHO_URL,
    readNode: createClashNodeReader(),
    preferNodes,
    publish: publishCrawl,
    isolationAccountUid: authorization.isolationAccountUid,
    cacheStats: cacheGovernor.stats,
    coverStats: coverConnection.queueStats,
  });

  const { logJournal, logQuery, logDiagnostics } = createLogWiring({
    db, clock, crawlRepo, listVersions: crawlVersions.listByWork, identityRepo: repo,
  });
  const backupDomain = createBackupWiring({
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
    panelReader: createPanelReader(config.dbFile, lifetime.signal),
    importDomain,
    coverConnection,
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
  server.on('request', handle);
  server.once('close', () => {
    lifetime.abort();
    perfDiagnostics.close().catch(() => {});
  });
  announce(server);
  server.listen(config.port, config.host);
  await once(server, 'listening');
  perfDiagnostics.desktop('listening');
  sitePorts.restore(lifetime.signal);
  const preparePorts = startOnce(authorization.prepareStartupPorts);
  const startJobs = () => startStartupJobs({
    splitLocal: credits.splitLocal,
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
  });
  if (verified) {
    preparePorts(portObserver.observeExits, lifetime.signal, () => {
      if (crawlWiring.engine.hasPortWaiters()) crawlWiring.runTasks().catch(console.error);
    }).catch(console.error);
    const checked = startVerification().then(async ok => {
      if (lifetime.signal.aborted) return false;
      if (!ok) {
        lifetime.abort();
        stream.close();
        server.off('request', handle);
        server.on('request', createHandler({ routes: createRecoveryRoutes({ config, backupDir }), staticRoot: config.staticRoot }));
        db.close();
        console.error('R275 database check failed. Reload to recover.');
        return false;
      }
      await createBacklinkIndex(db).warm(lifetime.signal);
      await crawlRepo.warmPairReceipts(lifetime.signal);
      if (lifetime.signal.aborted) return false;
      awaitingCheck = false;
      const worker = new Worker(new URL('./wiring/history-worker.js', import.meta.url), { workerData: { historyFile: config.dbFile, boundary } });
      worker.once('message', history.resolve);
      worker.on('error', error => console.error('Startup history failed', error));
      worker.once('exit', code => {
        if (lifetime.signal.aborted) return;
        db.exec(`PRAGMA wal_autocheckpoint = ${checkpoint}`);
        if (!code) publishPanel({ reason: 'startup' });
      });
      return true;
    }).catch(error => {
      console.error('Database check failed', error);
      return false;
    });
    checked.then(ok => { if (ok) startJobs(); });
    return;
  }
  startJobs();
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
