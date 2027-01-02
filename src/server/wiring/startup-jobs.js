import { setTimeout as delay } from 'node:timers/promises';
import { enqueueWrite } from '../db.js';
import { walBackpressureDelayMs } from '../db-lifecycle.js';
import { migrateMatrix } from '../similarity/matrix.js';
import { auxiliaryEgressOf } from '../platform/egress-ports.js';
// 启动编排（从 main.js 按功能边界拆出）：图库启动校验、下载/备份/缓存维护启动、
// 画师改名、端口准备、启动查新、抓取轮登记与 DPY/相似轮续跑。组合根只调用一次。
import { startCacheMaintenance } from '../platform/cache-maintenance.js';
import { createStartupArtistRenameWiring } from './startup-artist-rename.js';
import { directArtists } from '../identity/startup-samples.js';
import { discoverPendingArtists, profileRequester } from './startup-identity.js';
import { refreshPendingProfiles } from '../identity/profile-discovery.js';
import { discoverBooruByFirstPartyWorks } from '../identity/booru-work-discovery.js';

export function startStartupJobs({
  splitLocal,
  detachLocal,
  signal,
  db,
  library,
  migration,
  download,
  backupDomain,
  cacheGovernor,
  startupRefresh,
  identityRepo,
  attributionRepo,
  platformClient,
  records,
  fetchGet,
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
  yieldBackground = () => new Promise(setImmediate),
  perfDiagnostics = null,
}) {
  const track = async (name, fn, detail = null) => {
    await yieldBackground();
    if (signal?.aborted) return;
    return (
      perfDiagnostics?.runInContext
        ? perfDiagnostics.runInContext({ kind: 'task', name, detail }, fn)
        : fn()
    );
  };
  track('startup.similarity_matrix', async () => {
    if (!db.prepare('SELECT 1 FROM similarity_conversion').get()) return;
    const dbFile = db.location();
    // 问题：原 4ms 预算叠加 WAL 健康时固定 25ms 休眠，事件循环略忙时迁移吞吐跌至 25 条/秒；
    // 放宽单片预算至 12ms 且 WAL 低于阈值时仅让出事件循环不额外休眠，超阈值仍 500ms 退避。
    while (!signal?.aborted && await enqueueWrite(db, () => migrateMatrix(db, 12))) {
      await yieldBackground();
      const waitMs = walBackpressureDelayMs(dbFile, { paceMs: 0 });
      if (waitMs > 0 && !signal?.aborted) {
        await delay(waitMs, undefined, { signal, ref: false }).catch(() => {});
      }
    }
  }).catch(error => console.error('Similarity conversion paused', error));
  const discover = (indexed, artistId) => track('startup.discover_pending', () => discoverPendingArtists({
    splitLocal,
    records,
    artistId,
    fetchGet,
    indexed,
    identityRepo, libraryRepo: library.repo, clientFor: platformClient, pool: platformPool, portObserver,
    pixivAuthorization: () => portsReady.catch(() => {}).then(authorization.pixivAuthorization),
    publish: publishIdentity,
  }), { artistId: artistId ?? null }).catch((err) => console.error('startup identity discovery failed', err));
  const libraryReady = migration.startupReady.then(async (ready) => {
    if (!ready) {
      console.warn('startup identity discovery skipped: migration not ready');
      return ready;
    }
    console.log('library startup scan started');
    if (detachLocal) {
      track('startup.local_catalog_detach', () => detachLocal(signal))
        .catch((err) => console.error('startup local catalog detach failed', err));
    }
    if (records) track('startup.profile_refresh', () => refreshPendingProfiles({
      identityRepo, libraryRepo: library.repo, publish: publishIdentity, signal, yieldBackground,
      profileRequest: profileRequester(platformClient, fetchGet),
      revisit: artistId => discover(undefined, artistId),
    })).catch(err => console.error('startup profile refresh failed', err));
    // 问题：G/R34 无独立画师主页表，原有按名取单条帖子的建表逻辑漏绑大量画师；
    // 启动后异步运行一手作品 2 图强证据发现（先按名全页查 source+MD5，未中再走全量 MD5 反查）。
    if (records) track('startup.booru_work_discovery', () => discoverBooruByFirstPartyWorks({
      db, identityRepo, clientFor: platformClient, publish: publishIdentity, signal, yieldBackground,
    })).catch(err => console.error('startup booru work discovery failed', err));
    await yieldBackground();
    if (signal?.aborted) return false;
    const queued = identityRepo.pendingArtistIds();
    const onIndexed = async verify => {
      console.log('library startup scan verifying pending samples', queued.size);
      const direct = await directArtists(identityRepo, library.repo, queued, verify, yieldBackground);
      discover({ direct, ready: libraryReady });
    };
    const refreshed = await track('startup.library_verify', () => library.verifyAtStartup(queued.size ? onIndexed : undefined));
    const scanned = Boolean(refreshed && !refreshed.scan.frozen);
    if (scanned) {
      console.log('library startup scan completed', refreshed.presence.checked);
      publishPanel({ reason: 'library_rescan' });
      if (!queued.size) discover();
    } else console.warn('library startup scan incomplete:', refreshed?.scan.reason ?? 'scan failed');
    return scanned;
  });
  download.start();
  backupDomain.daily.start();
  // 146/150：停用账号探活调度随进程启动——组合根显式补检一次（应用重启后不丢到点检查），
  // 定时器只负责后续小时节拍。
  health.runDueProbes().catch((err) => console.error('account health probe failed', err));
  health.startProbeScheduler({ immediate: false });
  startCacheMaintenance({ db, cacheGovernor, startupRefresh });
  const portsReady = authorization.prepareStartupPorts(portObserver.observeExits, signal, () => {
    if (crawlWiring.engine.hasPortWaiters()) crawlWiring.runTasks().catch(console.error);
  });
  const artistRenameJob = createStartupArtistRenameWiring({
    db,
    identityRepo,
    attributionRepo,
    library,
    clientFor: platformClient,
    pool: platformPool, portsReady, auxiliaryEgressOf,
    publishPanel,
    logger: (line) => console.log(line),
  });
  libraryReady
    .then((ready) => ready && track('startup.artist_rename', () => artistRenameJob.run()))
    .catch((err) => console.error('artist rename startup failed', err));
  // 614/616：已绑定画师从持久化范围恢复，扫描中新确认的画师由 enroll 加入同轮。
  // 改名依赖完整图库，抓取无需等待全盘读图和逐目录反查。
  Promise.all([portsReady, migration.startupReady])
    .then(() => track('startup.refresh_round', () => startupRefresh.startRound()))
    .catch((err) => console.error('startup preparation failed', err));
  const roundJob = Promise.resolve().then(() => track('startup.crawl_register', () => crawlStartup.register(migration.startupReady)));
  roundJob.then(crawlWiring.runTasks).catch(err => console.error('startup crawl failed', err));
  // GM-122 / GM-304：启动轮后续跑 DPY、相似轮与一次性历史去重回补（完成后 O(1) 跳过）。
  roundJob
    .then(() => track('startup.dpy_resume', () => dpyFoundation.computation.resume()))
    .then(() => track('startup.similarity_resume', () => similarityDomain.drive.resume()))
    .then(() => track('startup.dedup_backfill', () => similarityDomain.drive.runDedupBackfill?.({ signal })))
    .catch((err) => console.error('startup refresh failed', err));
}
