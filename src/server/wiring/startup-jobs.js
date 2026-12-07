// 启动编排（从 main.js 按功能边界拆出）：图库启动校验、下载/备份/缓存维护启动、
// 画师改名、端口准备、启动查新、抓取轮登记与 DPY/相似轮续跑。组合根只调用一次。
import { startCacheMaintenance } from '../platform/cache-maintenance.js';
import { createStartupArtistRenameWiring } from './startup-artist-rename.js';
import { discoverPendingArtists } from './startup-identity.js';

export function startStartupJobs({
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
  platformPool,
  publishPanel,
  publishIdentity,
  authorization,
  portObserver,
  crawlStartup,
  crawlWiring,
  dpyFoundation,
  similarityDomain,
}) {
  let scanned = false;
  const libraryReady = migration.startupReady.then(async (ready) => {
    if (ready) {
      const refreshed = await library.verifyAtStartup();
      scanned = Boolean(refreshed && !refreshed.scan.frozen);
      if (scanned) publishPanel({ reason: 'library_rescan' });
    }
    return ready;
  });
  download.start();
  backupDomain.daily.start();
  startCacheMaintenance({ db, cacheGovernor, startupRefresh });
  const artistRenameJob = createStartupArtistRenameWiring({
    db,
    identityRepo,
    attributionRepo,
    library,
    clientFor: platformClient,
    pool: platformPool,
    publishPanel,
    logger: (line) => console.log(line),
  });
  const portsReady = authorization.prepareStartupPorts(portObserver.observeExits);
  libraryReady.then(() => scanned && discoverPendingArtists({
    identityRepo, libraryRepo: library.repo, clientFor: platformClient, pool: platformPool,
    pixivAuthorization: () => portsReady.catch(() => {}).then(authorization.pixivAuthorization),
    publish: publishIdentity,
  })).catch((err) => console.error('startup identity discovery failed', err));
  const roundJob = portsReady
    .then(() => libraryReady)
    .then((ready) => ready && artistRenameJob.run())
    .catch((err) => console.error('artist rename startup failed', err))
    .then(() => startupRefresh.startRound())
    .then(() => crawlStartup.register())
    .then(crawlWiring.runTasks);
  // GM-122 / GM-304：启动轮后续跑 DPY 和相似轮。
  roundJob
    .then(() => dpyFoundation.computation.resume())
    .then(() => similarityDomain.drive.resume())
    .catch((err) => console.error('startup refresh failed', err));
}
