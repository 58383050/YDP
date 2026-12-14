import http from 'node:http';
import path from 'node:path';
import { loadConfig } from './config.js';
import { loadLocalCredentialKey } from './credential-key.js';
import { bootstrapDatabase } from './db-bootstrap.js';
import { startRecoveryServer } from './recovery/server.js';
import { createHandler } from './http.js';
import { createRoutes } from './http/routes.js';
import { createIdentityRepository } from './identity/repository.js';
import { createAccountHealthWiring } from './wiring/account-health.js';
import { createSocietyServices } from './identity/societies.js';
import { indexStoredCircles } from './platform/works/metadata.js';

import { createEventStream, PANEL_CHANGED, REVIEW_CHANGED, CRAWL_CHANGED, WATERFALL_CHANGED, DOWNLOAD_CHANGED, COVER_READY, IDENTITY_CHANGED, NOTIFICATIONS_CHANGED } from './artist-panel/stream.js';
import { createLibraryServices } from './library/routes.js';
import { createMigrationWiring } from './wiring/migration-domain.js';
import { createAttributionRepository } from './attribution/repository.js';
import { createReviewServices } from './attribution/review.js';
import { createAiGate } from './attribution/ai-proposals.js';
import { buildRepairPlan } from './library/repair.js';
import { createAccountRepository } from './platform/accounts/repository.js';
import { createAccountLogin } from './platform/accounts/login.js';
import { setRecoveryConsumer } from './platform/sessions.js';
import { createPortPool } from './platform/port-pool.js';
import { createPortQualifier } from './platform/port-qualification.js';
import { auxiliaryEgressOf } from './platform/egress-ports.js';
import { createFactJournal } from './platform/fact-journal.js';
import { createCacheGovernor } from './platform/cache-governor.js';
import { createStartupRefresh } from './platform/refresh.js';
import { createBackfill } from './platform/works/backfill.js';
import { createRecordFetcher } from './platform/works/record-fetcher.js';
import { createVersions } from './platform/works/versions.js';
import { createAuthorization } from './platform/authorization.js';
import { createCrawlRepository } from './crawl/repository.js';
import { createRounds } from './crawl/rounds.js';
import { createScheduler } from './crawl/scheduler.js';
import { createRescanQueue } from './crawl/queue.js';
import { createPortObserver } from './crawl/port-observer.js';
import { createPixivPreference } from './platform/pixiv-node-probe.js';
import { createClashNodeReader } from './platform/clash-node.js';
import { createCrawlStartup } from './crawl/startup.js';
import { createDpyFoundation } from './wiring/dpy.js';
import { createSimilarityDomain } from './wiring/similarity.js';
import { createCrawlEngineWiring } from './wiring/crawl-engine.js';
import { createWaterfallDomain } from './waterfall/domain.js';
import { createAdapterRegistry } from './platform/adapters/registry.js';
import { createLogWiring } from './wiring/log-domain.js';
import { platformFactsFile, loginBoundFact, createLapseOf } from './wiring/login-facts.js';
import { createMiscSearchDomain } from './wiring/misc-search.js';
import { createDownloadWiring } from './wiring/download-domain.js';
import { createBackupWiring } from './wiring/backup-domain.js';
import { createImportWiring } from './wiring/import-domain.js';
import { createCoverConnection } from './cover/similarity-provider.js';
import { createPlatformClientFactory, activeAccountsOf } from './wiring/platform-clients.js';
import { createPendingArbitrationQueue } from './arbitration/pending-queue.js';
import { startStartupJobs } from './wiring/startup-jobs.js';
import { discoverPendingArtists } from './wiring/startup-identity.js';
import { admitJxlDecoder } from './image/jxl-decoder.js';

const config = loadConfig();
const boot = bootstrapDatabase({ config });
// JXL 是正式支持格式（seq 80）：桌面入口与 npm start 共用同一真实解码准入，
// 缺失时不进入正常运行态（不监听、不发就绪地址）；恢复模式只做备份恢复，不在此列。
if (boot.mode !== 'recovery') {
  const jxl = await admitJxlDecoder();
  if (!jxl.available) {
    console.error(`JXL_DECODER_UNAVAILABLE command=${jxl.command} reason=${jxl.reason}`);
    process.exit(1);
  }
}
const listener = boot.mode === 'recovery'
  ? startRecoveryServer({ config, backupDir: boot.backupDir })
  : startNormalServer(boot.db);
listener.once('listening', () => {
  const url = `http://${config.host}:${listener.address().port}/`;
  if (boot.mode !== 'recovery') console.log(`R275 访问地址: ${url}`);
  process.send?.(url);
});

function startNormalServer(db) {

// D5：平台事实日志——812/813、90 pending、594 补捞的唯一落盘载体（JSONL），消费侧按行读文件。
// @state-holder 组合根槽：library／authorization／recordFetcher／portObserver（单次赋值）、platformClients（有界缓存）；构造序见 legacy-remediation-plan.md §2.1 S-13。
const factJournal = createFactJournal({ file: platformFactsFile(config.dataDir) });

// 授权面在 repo 之前声明：onAccountAdded 是惰性包装，运行时才取值（与 observeSeam 同型）。
let authorization;
const repo = createIdentityRepository(db, {
  // 594 绑定补捞触发位（二审 r4 D4）：画师账号绑定写入（binding.js 唯一写入路径经 repo.addAccount）
  // → 历史回捞；登录 onBound 不再触发补捞（授权身份≠画师目标）。回调实现在文件尾（函数声明提升）。
  onAccountAdded: (fact) => authorization.onArtistAccountBound(fact),
  onFetchScopeAdded: (id) => Promise.resolve(id).then(crawlStartup.enroll).catch(console.error),
});
const societies = createSocietyServices(repo);
indexStoredCircles(db, societies.onTags);

// M4 归属与审核：组合根只做接线，域内不反向 import 上层（§3.1 单向依赖）。
// review 域的清单生成经注入 buildRepairPlan（§3.3 登记的跨域调用，不 import library）；
// 图库根经闭包取既有 pathConfig（批准清单与执行同根）。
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
const review = createReviewServices({
  attributionRepo,
  identityRepo: repo,
  publish: publishReview,
  buildRepairPlan,
  getLibraryRoot: () => library.pathConfig.root(),
});
const ai = createAiGate({ attributionRepo, applyDecision: review.applyDecision, publish: publishReview });

// B02 账号域（§1.1）：存储与登录服务；组合根注入 credentialKey（§2.4）与 publish（812）。
const platformRepo = createAccountRepository(db);

// B02 M5：端口池、响应缓存治理、记录获取面与历史补捞（§1.1/§1.3）。
const platformPool = createPortPool();
const cacheGovernor = createCacheGovernor({ db, dataDir: config.dataDir });
// seq 536 第 5 段：五字段待核队列的唯一载体（JSONL 追加事实）。
const pendingArbitration = createPendingArbitrationQueue({
  file: path.join(config.dataDir, 'pending-arbitration.jsonl'),
});

// 平台客户端单点组装＝wiring/platform-clients.js；组合根只保留工厂实例。
const platformClient = createPlatformClientFactory(db);

const platformBackfill = createBackfill(db, { onTags: societies.onTags, recordPageFacts: ({ workId, source }) => crawlRepo.recordPageFactForWork({ workId, source, kind: 'page_facts_known', ts: clock() }) });

// 239：全池与正式口共用同一公网出口回显。
const EXIT_ECHO_URL = 'https://api.ipify.org';
let portObserver = null;
const observeSeam = {
  taskRecorder: (task) => portObserver.taskRecorder(task),
};

const platformLogin = createAccountLogin({
  db,
  repo: platformRepo,
  credentialKey: config.credentialKey ?? loadLocalCredentialKey(config.dataDir),
  publish: publishLoginFact,
  lapseOf: createLapseOf(platformFactsFile(config.dataDir)),
  onPortChanged: (port) => authorization.qualifyPixivPorts(port).catch(console.error),
  onBound: (detail) => {
    factJournal.append(loginBoundFact(detail.platform, detail.accountUid));
    if (detail.platform !== 'P') return;
    // seq 90 恢复入口（F-02）：先让端口按新授权完成资格登记，再消费待核验事实；
    // 否则恢复轮会在无合格口时把同一待办再次挂账，直到下一次启动。
    authorization.qualifyPixivPorts(undefined, detail.port)
      .catch((err) =>
        factJournal.append({
          type: 'port_qualification_failed',
          platform: detail.platform,
          accountUid: detail.accountUid,
          reason: String(err?.message ?? err),
        }))
      .then(() => startupRefresh.resumePending());
  },
});
const recordFetcher = createRecordFetcher({ clients: platformClient, pool: platformPool, observe: observeSeam, auxiliaryEgressOf });

// r5 B1：六项端口资格实际核验的唯一实现（port-qualification.js）；组合根只注入既有权威
// 会话校验（login.verifySession，探测经该口 egress）与池——无常量、无第二出网注入点。
const portQualifier = createPortQualifier({
  pool: platformPool,
  verifySession: platformLogin.verifySession,
  observeExit: (port) => portObserver.observeExits(port),
  nodeRefs: () => portObserver.nodeRefs(),
});

// 授权/补捞面（存量整改 2-1）：依赖全经参数注入，构造序在本行之后。
authorization = createAuthorization({
  db,
  login: platformLogin,
  journal: factJournal,
  records: recordFetcher,
  backfill: platformBackfill,
  ports: portQualifier,
});

// 90 启动查新（每启动一轮；缓存先行、逐画师账号核验、同轮去重）。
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

const isImportPending = () => importDomain.isImportPending();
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
const download = createDownloadWiring({
  isImportPending: migration.isSaveHeld,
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

// B04 M1 抓取轮次域装配（方案 §2.4）：010 五表唯一写者＝crawl/repository.js；
// 轮次登记挂启动链（seq 614/1100：仅启动触发）；rescan 提交面＝POST /api/crawl/rescan（625）。
const crawlRepo = createCrawlRepository(db);
// 页事实测量面（205/259：应收录页全集实测）＝platform/works/versions.js 的唯一查询实现
const crawlVersions = createVersions(db);
const crawlScheduler = createScheduler({
  repository: crawlRepo,
  isSelected: (artistId) => repo.isSelected(artistId),
  clock,
});
const crawlQueue = createRescanQueue({ repository: crawlRepo, clock });

// B05 M5 组合根装配（§2.1 F-13 单向）：DPY 基础 → 瀑布流域（唯一装配，R2-B08）→
// 相似域（coverProvider 未就位时 runner=null，不构造 executor／admission）。
// DPY 编排的逐账号历史事实提供方（accountBoundaryOf）属 @B06 供货，未就位＝null：
// 端点据 state 返回 503 dpy_account_provider_unavailable，不构造半截计算、不写伪 marker。
const dpyFoundation = createDpyFoundation({
  db,
  identityRepo: repo,
  pagesOf: (query) => waterfallDomain.pageDates.pagesOf(query),
  postedAtOf: (workId) => waterfallDomain.postedAt.postedAtOf(workId),
  accountBoundaryOf: null,
  clock,
});
// seq 60/76/88：图源适配器状态与实例验收的唯一注册表（组合根一次装配）。
const adapterRegistry = createAdapterRegistry(db);
// 读面延迟取值注入，两域构造顺序不敏感（R2-B03）；相似域取瀑布流域导出面。
const waterfallDomain = createWaterfallDomain({
  db,
  identityRepo: repo,
  crawlRepo,
  libraryRepo: library.repo,
  adapterRegistry,
  similarityRead: () => similarityDomain.read,
  markers: dpyFoundation.repository.listMarkers,
  rotAngleOf: library.rotationAngleOf,
  attributionRepo,
  clock,
});
const coverConnection = createCoverConnection();
const similarityDomain = createSimilarityDomain({
  isImportPending,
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
// B09 第二段（seq 525/526）：杂图搜图域。三站来源不注入实现＝生产默认 createUnconnectedSources()，
// 零外连；目录枚举与逐图编排只读用户给定目录，不改图库、不写原图。
const miscSearchDomain = createMiscSearchDomain({ db, identityRepo: repo, clock });
const crawlRounds = createRounds({
  repository: crawlRepo,
  clock,
  listVersions: crawlVersions.listByWork,
  onRoundClosed: (roundId) => similarityDomain.drive.onRoundClosed(roundId),
});

// B04 M3 端口观测装配（方案 §8.6）：观测发布挂既有单条 SSE（crawl-changed）；隔离比对账号
// ＝活动授权账号（activePixivAccountUids 唯一查询）；263 缓存健康＝cache-governor 只读统计。
portObserver = createPortObserver({
  repository: crawlRepo,
  pool: platformPool,
  clock,
  echoUrl: EXIT_ECHO_URL,
  readNode: createClashNodeReader(),
  preferNodes: createPixivPreference(config.platformBaseUrl),
  publish: publishCrawl,
  isolationAccountUid: authorization.isolationAccountUid,
  cacheStats: () => cacheGovernor.stats(),
});

// 日志域装配在 wiring/log-domain.js（011 唯一写者＝logs/journal.js）。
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

// 813 恢复事件消费位（二审 r4 D5 接真）：消费方 B06 RUN-04 未建成，恢复事实落可读载体
// factJournal——消费侧 B06 RUN-04 按行读文件（r5 B2：读取面随消费者落盘，本批不设无读者公开面）。
setRecoveryConsumer((event) => factJournal.append({ type: 'recovery_event', ...event }));

// 812/§1.3 publish 注入位：登录失效/恢复事实唯一落 factJournal（D5）；
// 事实产生与回调触发由 B02 集成用例验证（卷三 §7）；B08 展示面建成后按行读文件消费。
function publishLoginFact(detail) {
  factJournal.append(detail);
}

// 抓取执行驱动（engine 实例 + 重扫单飞 + 进页提交）由 wiring/crawl-engine.js 承载；
// 组合根只注入既有依赖，不在装配层保留第二份执行逻辑。
const crawlWiring = createCrawlEngineWiring({
  onTags: societies.onTags,
  publishPanel,
  publishCrawl,
  coverProvider: coverConnection.provider,
  similarity: similarityDomain.drive.admit,
  isImportPending,
  db,
  crawlRepo,
  crawlRounds,
  crawlScheduler,
  crawlQueue,
  clock,
  accountRecordsOf: recordFetcher.fetchAccountRecords,
  authorizationOf: authorization.readyPixivAuthorization,
  // seq 60 (2)：已关闭的未来新图源不再进入后续来源发现/抓取；基础 P/Y/D 不提供关闭入口。
  accountsOf: activeAccountsOf(repo, platformClient.isActive),
});

// /api/exit 执行时才读取 server 与 handle。
const services = {
  importDomain,
  auxiliaryEgressOf,
  coverConnection,
  dataDir: config.dataDir,
  repo,
  publishPanel,
  publishCover(detail) {
    crawlWiring.onCoverReady(detail);
    stream.publish(COVER_READY, detail);
  },
  publishIdentity,
  discoverArtist: artistId => discoverPendingArtists({
    records: recordFetcher,
    artistId, identityRepo: repo, libraryRepo: library.repo, clientFor: platformClient,
    pool: platformPool, pixivAuthorization: authorization.pixivAuthorization, publish: publishIdentity,
  }).catch(console.error),
  publishNotifications: (detail) => stream.publish(NOTIFICATIONS_CHANGED, detail),
  library,
  health,
  stream,
  societies,
  logJournal,
  logQuery,
  logDiagnostics,
  // 进页链只交出「提交即执行」的队列面，engine 留在组合根。
  crawlQueue: crawlWiring.rescanQueue,
  portObserver,
  crawlRepo,
  crawlVersions,
  db,
  clock,
  review,
  ai,
  identifyBaseUrl: config.platformBaseUrl,
  platformRepo,
  platformLogin,
  accountsReady: platformLogin.restorePlatformSessions().catch((err) => console.error('account restore failed', err)),
  platformPool,
  // B05 M4：预览取图的单作品 URL 解析＝同一客户端工厂（既有单点，不新建客户端）。
  platformClient,
  dpyComputation: dpyFoundation.computation,
  dpyRepository: dpyFoundation.repository,
  // R2-B08：瀑布流域已由组合根装配一次（marker 在其内注入），HTTP 域只收这一个实例。
  waterfallDomain,
  // R2-B03：HTTP 只认相似域导出的驱动面；读面唯一通路是 waterfallDomain.similarity。
  similarityDrive: similarityDomain.drive,
  miscSearch: miscSearchDomain,
  download,
  backupDomain,
  migration,
  pendingArbitration,
  adapterRegistry,
};
const routes = createRoutes(services, {
  getServer: () => server,
  getInflight: () => handle.inflight(),
});
const handle = createHandler({ routes, staticRoot: config.staticRoot });
const server = http.createServer(handle);
const lifetime = new AbortController();
server.once('close', () => lifetime.abort());
return server.listen(config.port, config.host, () => {
  startStartupJobs({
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
    authorization,
    portObserver,
    crawlStartup,
    crawlWiring,
    dpyFoundation,
    similarityDomain,
    health,
  });
});
}
