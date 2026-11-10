import http from 'node:http';
import path from 'node:path';
import { loadConfig } from './config.js';
import { openDatabase, migrate } from './db.js';
import { createHandler } from './http.js';
import { createIdentityRepository } from './identity/repository.js';
import { createIdentityRoutes } from './identity/routes.js';
import { createIdentifyRoutes } from './identity/identify.js';
import { createSocietyServices } from './identity/societies.js';
import { createLibraryServices, createLibraryRoutes } from './library/routes.js';
import { createEventStream, PANEL_CHANGED, REVIEW_CHANGED } from './artist-panel/stream.js';
import { createPanelRoutes } from './artist-panel/routes.js';
import { createAccountHealthServices, createAccountHealthRoutes } from './account-health/routes.js';
import { createAttributionRepository } from './attribution/repository.js';
import { createReviewServices } from './attribution/review.js';
import { createAiGate } from './attribution/ai-proposals.js';
import { createAttributionRoutes } from './attribution/routes.js';
import { buildRepairPlan } from './library/repair.js';
import { createAccountRepository } from './platform/accounts/repository.js';
import { createAccountLogin } from './platform/accounts/login.js';
import { setRecoveryConsumer } from './platform/sessions.js';
import { createPlatformRoutes } from './platform/routes.js';
import { createConnectionState } from './platform/connection-state.js';
import { createPortPool } from './platform/port-pool.js';
import { createPortQualifier } from './platform/port-qualification.js';
import { createFactJournal } from './platform/fact-journal.js';
import { createCacheGovernor } from './platform/cache-governor.js';
import { createStartupRefresh } from './platform/refresh.js';
import { createBackfill, createRecordFetcher } from './platform/works/backfill.js';
import { LIMITS } from './platform/limits.js';
import { createPixivClient } from './platform/adapters/pixiv.js';
import { createMoebooruClient } from './platform/adapters/yandere.js';
import { createDanbooruClient } from './platform/adapters/danbooru.js';
import { createCrawlRepository } from './crawl/repository.js';
import { createRounds } from './crawl/rounds.js';
import { createScheduler } from './crawl/scheduler.js';
import { createRescanQueue } from './crawl/queue.js';
import { createCrawlRoutes } from './crawl/routes.js';
import { decideFetchMode, isManaged } from './crawl/scope.js';

const config = loadConfig();
const db = openDatabase(config.dbFile);
migrate(db);

// D5（二审 r4）：平台事实日志——812 登录失效/恢复、813 恢复事件、90 查新未完成核验（pending）
// 与 594 补捞结果的唯一可读落盘载体（JSONL，子系统按行读文件消费：B06 RUN-04、B08 提示面；r5 B2 消费侧未建，读取面随承接方落盘）。
// publishLoginFact/setRecoveryConsumer 不再是空函数/恒等函数——都落这里，无第二事实表示。
const factJournal = createFactJournal({ file: path.join(config.dataDir, 'platform-facts.jsonl') });

const repo = createIdentityRepository(db, {
  // 594 绑定补捞触发位（二审 r4 D4）：画师账号绑定写入（binding.js 唯一写入路径经 repo.addAccount）
  // → 历史回捞；登录 onBound 不再触发补捞（授权身份≠画师目标）。回调实现在文件尾（函数声明提升）。
  onAccountAdded: (fact) => onArtistAccountBound(fact),
});
const societies = createSocietyServices(repo);

// M4 归属与审核：组合根只做接线，域内不反向 import 上层（§3.1 单向依赖）。
// review 域的清单生成经注入 buildRepairPlan（§3.3 登记的跨域调用，不 import library）；
// 图库根经闭包取既有 pathConfig（批准清单与执行同根）。
let library = null;
const stream = createEventStream();
const clock = () => Date.now();
const publishPanel = (detail) => stream.publish(PANEL_CHANGED, detail);
const publishReview = (detail) => stream.publish(REVIEW_CHANGED, detail);
const health = createAccountHealthServices({ db, clock, publish: publishPanel });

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

// 平台客户端单点组装（origin 唯一来源＝source_adapter.target_domain 登记，与 login.baseUrlFor 同源）；
// K（pending_verification）不产生流量，不建客户端。
const platformClients = new Map();
function platformClient(source) {
  if (!platformClients.has(source)) {
    const origin = db.prepare('SELECT target_domain FROM source_adapter WHERE source = ?').get(source)?.target_domain;
    let client;
    if (source === 'P') client = createPixivClient(origin ? { origin } : {});
    else if (source === 'D') client = createDanbooruClient(origin ? { origin } : {});
    else client = createMoebooruClient(origin ? { origin } : {}); // Y（及将来同族）
    platformClients.set(source, client);
  }
  return platformClients.get(source);
}

const platformBackfill = createBackfill(db);
let recordFetcher; // 构造序：login 的 onBound 闭包运行时才触达；赋值后单点接线

// R09-PORT-01 六项资格逐口实际核验（二审 r4 D1 去常量化、r5 B1 真实证据、r6 R3-B01 读链）：
// 核验动作在 port-qualification.js——探测＝login 既有权威会话校验经该口 egress 发起；隔离＝
// 读池内出口登记事实（未登记→isolation=null 未核验，整口如实不合格并暂停该口请求，G-CAND-251）；
// 出口观测登记的生产供给方＝B04 seq 239 承接（本批不造出口事实、不为能跑置 true）。
async function qualifyPixivPorts(accountUid) {
  const cookies = platformLogin.cookiesFor('P', accountUid);
  for (const port of LIMITS.PORT_CANDIDATES) {
    await portQualifier.qualifyPort({ port, accountUid, cookies });
  }
}

const platformLogin = createAccountLogin({
  db,
  repo: platformRepo,
  credentialKey: config.credentialKey,
  publish: publishLoginFact,
  dataDir: config.dataDir,
  // 登录完成＝授权身份确立（二审 r4 D4）：只做端口资格登记（Cookie 归属授权账号）。
  // 历史补捞不再在此触发——补捞对象是画师账号（account 表），触发位是绑定写入（repo.onAccountAdded）。
  onBound: (detail) => {
    if (detail.platform !== 'P') return;
    qualifyPixivPorts(detail.accountUid).catch((err) =>
      factJournal.append({
        type: 'port_qualification_failed',
        platform: detail.platform,
        accountUid: detail.accountUid,
        reason: String(err?.message ?? err),
      }),
    );
  },
});
recordFetcher = createRecordFetcher({ login: platformLogin, clients: platformClient, pool: platformPool });

// r5 B1：六项端口资格实际核验的唯一实现（port-qualification.js）；组合根只注入既有权威
// 会话校验（login.verifySession，探测经该口 egress）与池——无常量、无第二出网注入点。
const portQualifier = createPortQualifier({ pool: platformPool, verifySession: platformLogin.verifySession });

// 授权身份分辨点（二审 r4 D4，唯一实现）：核验目标＝account 表管理记录；授权＝platform_account
// 活动行的已存凭据（解密经 login 域单点 cookiesFor）。凭据只用于授权与池账号隔离，不决定目标。
function pixivAuthorization() {
  for (const row of db
    .prepare("SELECT account_uid FROM platform_account WHERE platform = 'P' AND status = 'active' ORDER BY id")
    .all()) {
    const cookies = platformLogin.cookiesFor('P', row.account_uid);
    if (cookies) return { accountUid: row.account_uid, cookies };
  }
  return null;
}

// 594 绑定补捞（二审 r4 D4）：identity 域绑定写入事实 → 该画师账号历史回捞。P 走授权身份
// 凭据＋端口池链；D/Y 直连取数（与登录 onBound 时代的取数链同型，仅触发源改为绑定写入）。
// 结果与失败都落事实日志（D5）：不虚报、不静默吞掉。
function onArtistAccountBound({ platform, accountUid }) {
  const job = (async () => {
    if (platform === 'P') {
      const auth = pixivAuthorization();
      if (!auth) throw new Error('no_credential');
      await qualifyPixivPorts(auth.accountUid);
      return recordFetcher.fetchAccountRecords('P', accountUid, auth.accountUid);
    }
    return recordFetcher.fetchAccountRecords(platform, accountUid);
  })();
  job
    .then((records) => platformBackfill.runBackfill(platform, async () => records))
    .then((r) => factJournal.append({ type: 'backfill_completed', platform, accountUid, total: r.total }))
    .catch((err) =>
      factJournal.append({ type: 'backfill_failed', platform, accountUid, reason: String(err?.message ?? err) }),
    );
}

// 90 启动查新（每启动一轮；缓存先行、逐画师账号核验、同轮去重）。
const startupRefresh = createStartupRefresh({
  db,
  login: platformLogin,
  authorization: pixivAuthorization,
  clients: platformClient,
  pool: platformPool,
  governor: cacheGovernor,
  backfill: platformBackfill,
  records: recordFetcher,
  publish: publishLoginFact,
  journal: factJournal,
});

// M3 账号健康：组合根只做接线（既有模式）。
// GET /api/artist-panel 与 SSE 端点随 M3 落地；M4 起 payload 增 societies 混排读面（474）。
library = createLibraryServices({
  db,
  identityRepo: repo,
  config,
  attributionRepo,
  repairApproval: review.repairApproval, // 497 批准/执行闭合：apply 端点按批准读取（§9.2-5）
});

// B04 M1 抓取轮次域装配（方案 §2.4）：010 五表唯一写者＝crawl/repository.js；
// 轮次登记挂启动链（seq 614/1100：仅启动触发）；rescan 提交面＝POST /api/crawl/rescan（625）。
// 执行编排（crawl/engine.js）的相似检索/封面缓存被调方属 B05/B06（§10.4 承担链），其生产
// 接线随被调方落地里程碑进行——本 M 未构造 engine（功能欠账，见 artifacts/B04/m1-report.md
// §5-1；接线随 B05/B06 组合根落地）。
const crawlRepo = createCrawlRepository(db);
const crawlRounds = createRounds({ repository: crawlRepo, clock });
const crawlScheduler = createScheduler({
  repository: crawlRepo,
  isSelected: (artistId) => repo.isSelected(artistId),
  clock,
});
const crawlQueue = createRescanQueue({ repository: crawlRepo, clock });
const crawlStartup = {
  // 614/616/248/619：启动轮登记——复用未关闭轮次批次身份、进行中任务不重复创建；
  // 616/621：中断任务按已持久化进度回队；628/631：重扫队列恢复且顺序不变。
  register() {
    const round = crawlRounds.ensureStartupRound();
    for (const row of db.prepare('SELECT artist_id FROM artist_fetch_scope').all()) {
      const accounts = repo
        .listAccounts(row.artist_id)
        .map((a) => ({ platform: a.platform, accountUid: a.account_uid, firstFullDone: a.first_full_done }));
      crawlScheduler.ensureTask({ roundId: round.id, artistId: row.artist_id, scope: decideFetchMode(accounts[0]) });
    }
    crawlScheduler.recover();
    crawlQueue.recover();
    return round;
  },
};

const routes = [
  {
    method: 'GET',
    path: '/api/health',
    handler: () => ({ status: 'ok' }),
  },
  ...createIdentityRoutes({ repo }),
  // §5.1 POST /api/identify（seq 10）：单条 URL/编号提交时同步一次检索，返回候选（C12）。
  ...createIdentifyRoutes({ repo }),
  ...createLibraryRoutes({ services: library }),
  // §5.1：画师侧栏只读取面（含账号健康状态归并、M4 社团混排）与 SSE 变更流。
  // 144（B12 已登记移交）：读取面不再拼装主页 URL，组合根不再向其传平台 origin。
  ...createPanelRoutes({ repo, health: health.repo, stream, societies }),
  // B04 §5.1 POST /api/crawl/rescan（625/624）：经 rescan_queue 提交，无取消排队入口（627）。
  ...createCrawlRoutes({ queue: crawlQueue, isManaged: (artistId) => isManaged(repo.getFetchScope(artistId)) }),
  ...createAccountHealthRoutes({ services: health }),
  // §4：归属与审核 11 端点（M4）。
  ...createAttributionRoutes({ review, ai, societies }),
  // B02 平台域（§1.3 跨域调用点）：credentialKey 与 publish 注入 login.js（§2.4 / 812）；
  // connection＝815/816 ping 语义（M7，connection-state.js 唯一实现）。
  ...createPlatformRoutes({ db, repo: platformRepo, login: platformLogin, connection: createConnectionState() }),
];

// 813 恢复事件消费位（二审 r4 D5 接真）：消费方 B06 RUN-04 未建成，恢复事实落可读载体
// factJournal——消费侧 B06 RUN-04 按行读文件（r5 B2：读取面随消费者落盘，本批不设无读者公开面）。
setRecoveryConsumer((event) => factJournal.append({ type: 'recovery_event', ...event }));

// 812/§1.3 publish 注入位：登录失效/恢复事实唯一落 factJournal（D5）；
// 事实产生与回调触发由 B02 集成用例验证（卷三 §7）；B08 展示面建成后按行读文件消费。
function publishLoginFact(detail) {
  factJournal.append(detail);
}

const server = http.createServer(createHandler({ routes, staticRoot: config.staticRoot }));
server.listen(config.port, config.host, () => {
  console.log(`R275 访问地址: http://${config.host}:${config.port}/`);
  // 585：后端启动时统一核查一次本地正式原图存在性（586：后台执行，不阻塞监听）。
  library.presence.verifyPresence().catch((err) => console.error('presence check failed', err));
  // 90：每启动一轮启动查新（缓存先行展示、逐画师账号在线核验；先登记端口资格再开轮）。
  // 资格登记随授权身份（D4）：无授权凭据则不登记，核验照常发起并以 no_credential 如实落 pending。
  // B04：crawl 轮次登记挂同一启动链（seq 614/1100——唯一开轮位，仅启动触发）。
  const auth = pixivAuthorization();
  const roundJob = auth
    ? qualifyPixivPorts(auth.accountUid).then(() => startupRefresh.startRound()).then(() => crawlStartup.register())
    : Promise.resolve(startupRefresh.startRound()).then(() => crawlStartup.register());
  roundJob.catch((err) => console.error('startup refresh failed', err));
  // 91：响应缓存安全整理＋数据库压缩（后台一次，不阻塞监听；无守护进程、无定时器）。
  // 托管集合＝account 表画师账号（D4）——与启动查新的缓存键同源，不取授权身份集合。
  const managedUids = db
    .prepare("SELECT account_uid FROM account WHERE platform = 'P' AND status = 'active'")
    .all()
    .map((r) => r.account_uid);
  Promise.resolve()
    .then(() => cacheGovernor.sweep({ managedUids, inFlightKeys: () => startupRefresh.inFlightCacheKeys() }))
    .then(() => cacheGovernor.compress())
    .catch((err) => console.error('cache sweep failed', err));
});
