// 组合根其余业务域模块的并行加载表：首屏就绪后装载，不阻塞静态资源与首屏瀑布流渲染。
export async function loadDomainModules() {
  const [
    { createAccountHealthWiring }, { createSocietyServices }, { indexStoredCircles }, { createBacklinkIndex },
    { createLibraryServices }, { createMigrationWiring }, { createReviewServices },
    { createAiGate }, { buildRepairPlan }, { createSiteNetwork }, { setRecoveryConsumer },
    { createPortQualifier }, { createFactJournal }, { createCacheGovernor }, { createStartupRefresh },
    { createBackfill }, { createRecordFetcher }, { createVersions }, { createAuthorization },
    { createRounds }, { createScheduler }, { createRescanQueue },
    { createPortObserver }, { createCrawlStartup }, { createSimilarityDomain },
    { createCrawlEngineWiring }, { createDetailReader }, { restoreCircleIndex },
    { createLogWiring }, { platformFactsFile }, { createMiscSearchDomain },
    { createDownloadWiring }, { createBackupWiring }, { createImportWiring }, { createCoverConnection },
    { activeAccountsOf }, { createPendingArbitrationQueue }, { createCreditImport }, { createRoutes },
  ] = await Promise.all([
    import('./account-health.js'), import('../identity/societies.js'), import('../platform/works/metadata.js'),
    import('../platform/works/backlink-index.js'), import('../library/routes.js'), import('./migration-domain.js'),
    import('../attribution/review.js'), import('../attribution/ai-proposals.js'),
    import('../library/repair.js'), import('./site-network.js'), import('../platform/sessions.js'),
    import('../platform/port-qualification.js'), import('../platform/fact-journal.js'), import('../platform/cache-governor.js'),
    import('../platform/refresh.js'), import('../platform/works/backfill.js'), import('../platform/works/record-fetcher.js'),
    import('../platform/works/versions.js'), import('../platform/authorization.js'),
    import('../crawl/rounds.js'), import('../crawl/scheduler.js'), import('../crawl/queue.js'),
    import('../crawl/port-observer.js'), import('../crawl/startup.js'), import('./similarity.js'),
    import('./crawl-engine.js'), import('./view-snapshot.js'), import('./history.js'),
    import('./log-domain.js'), import('./login-facts.js'), import('./misc-search.js'),
    import('./download-domain.js'), import('./backup-domain.js'), import('./import-domain.js'),
    import('../cover/similarity-provider.js'), import('./platform-clients.js'),
    import('../arbitration/pending-queue.js'), import('../identity/credit-import.js'), import('../http/routes.js'),
  ]);
  return {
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
  };
}
