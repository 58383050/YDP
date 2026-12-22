// 路由装配唯一处（B05 M3 §4.1）：main.js 原 L279—320 的装配段整体下沉，组合根只传依赖。
// 依赖单向：本文件只调用各域导出的路由工厂，不反向 import main.js；isManaged 与
// createConnectionState 不依赖装配段局部变量，由本文件自行 import（不经 services 传入）。
// services 字段与 main.js 局部变量一一对应（22 个）；hooks 只有两个惰性形参：
// getServer＝/api/exit 停监听，getInflight＝排空判定（装配时只创建闭包、不求值）。
import { createIdentityRoutes } from '../identity/routes.js';
import { applyNameOrder, nameOrderRenames } from '../identity/names.js';
import { withTransaction } from '../db.js';
import { createLapseOf, platformFactsFile } from '../wiring/login-facts.js';
import { createIdentifyRoutes } from '../identity/identify.js';
import { createLibraryRoutes } from '../library/routes.js';
import { createArtistCrawlRead } from '../crawl/artist-panel-read.js';
import { createArtistNewSiteRead } from '../waterfall/new-site-ack.js';
import { createPanelRoutes } from '../artist-panel/routes.js';
import { createLogRoutes } from '../logs/routes.js';
import { createCrawlRoutes } from '../crawl/routes.js';
import { createDashboardServices } from '../crawl/dashboard-services.js';
import { createAccountHealthRoutes } from '../account-health/routes.js';
import { createAttributionRoutes } from '../attribution/routes.js';
import { createPlatformRoutes } from '../platform/routes.js';
import { createSettingsRoutes } from '../settings/routes.js';
import { createConnectionState } from '../platform/connection-state.js';
import { isManaged } from '../crawl/scope.js';
import { createWaterfallRoutes } from '../waterfall/routes.js';
import { createDpyRoutes } from '../dpy/routes.js';
import { createReveal } from '../waterfall/reveal.js';
import { createPriorityResolver } from '../platform/priority.js';
import { usableSession } from '../platform/sessions.js';
import { createHdFetcher } from '../preview/hd.js';
import { createPreviewCache } from '../preview/cache.js';
import { createPreviewRoutes } from '../preview/routes.js';
import { createDetailChannel } from '../preview/detail-channel.js';
import { createDetailQueue } from '../preview/detail-queue.js';
import { createFilePreviewStore } from '../preview/cache-store.js';
import { previewVersionOf } from '../preview/version.js';
import { createLifecycleRoutes } from '../lifecycle/routes.js';
import { createMiscSearchRoutes } from '../misc-search/routes.js';
import { createDownloadRoutes } from '../download/routes.js';
import { createRestoreRoutes, coverThumbnailVariantsOf } from '../restore/routes.js';
import { createCoverRoutes } from '../cover/routes.js';
import { createCoverWiring } from '../wiring/cover-domain.js';
import { createUiPrefs } from '../crawl/ui-prefs.js';
import { createNotificationWiring } from '../wiring/notification-domain.js';
import { createArbitrationRoutes } from '../arbitration/routes.js';
import { createSourceRoutes } from '../platform/source-routes.js';
import { attachServerContext } from '../perf/server-context.js';
import { badRequest, notFound } from '../errors.js';
import {
  HD_PREVIEW_CACHE_MAX_BYTES,
  MANAGED_BACKUP_KEEP_DAILY,
  parseHdPreviewCacheMaxBytes,
} from '../platform/ui-pref-catalog.js';
import fs from 'node:fs';
import path from 'node:path';

export function createRoutes(services, hooks) {
  const {
    dataDir = null,
    repo,
    library,
    health,
    stream,
    societies,
    logJournal,
    logQuery,
    logDiagnostics,
    crawlQueue,
    portObserver,
    crawlRepo,
    crawlVersions,
    db,
    clock,
    review,
    ai,
    platformRepo,
    platformLogin,
    accountsReady,
    platformClient,
    dpyComputation,
    dpyRepository,
    waterfallDomain,
    similarityDrive,
    miscSearch,
    download,
    backupDomain = null,
    importDomain = null,
    migration = null,
    coverConnection,
    publishCover = () => {},
    platformPool = null,
    pendingArbitration = null,
    adapterRegistry = null,
    perfDiagnostics = null,
  } = services;
  // B05 M4 域装配（§4.1／§5.5；R2-B08）：瀑布流域由组合根构造一次后传入，本层不再自建
  // repository/view（否则第二套装配即第二套事实，且丢 marker 注入）。预览取图链
  // routes→cache→hd 单向；hd 的注入面全在此给出（factsOf／priority／adapters／session／读字节）。
  const reveal = createReveal({ libraryRoot: () => library.pathConfig.root() });
  // 515：名称来源序保存即重算受影响画师的标准名（同事务），有换名才发面板变更。
  const priority = createPriorityResolver(db, {
    onNameOrder: (previous, next) => {
      // PF-004：换名清单由身份域唯一枚举点给出；搬盘前先预检整批目标。
      const renames = nameOrderRenames(repo, previous, next);
      const actuallyRenamed = renames.filter(({ artistId, standardName }) =>
        repo.currentName(artistId) !== standardName);
      const folderRenames = renames.filter(({ artistId }) => library?.repo.getFolder(artistId));
      // 名称序、当前名与全部目录搬移属于同一批事实：任一画师任何阶段失败时
      // 整批磁盘变更回退，再由外层事务回滚库；不能先落库、后逐项搬盘。
      const commitRenames = () => {
        if (folderRenames.length === 0) {
          applyNameOrder(repo, previous, next);
        } else {
          applyNameOrder(repo, previous, next);
          library.renamer.applyNameOrderRenames(folderRenames, (rename) =>
            library.renamer.renameArtistFolderOnce(rename), folderRenames.map(({ artistId }) => ({
            oldName: library.repo.getFolder(artistId)?.rel_path,
          })));
        }
      };
      withTransaction(db, commitRenames);
      if (actuallyRenamed.length > 0) services.publishPanel?.({ kind: 'name-priority' });
    },
  });
  // seq 95/96：Pixiv 详情独立通道（全部合格口、不占普通 3 槽）与当前/离开调度。
  const detailChannel = createDetailChannel({ pool: platformPool });
  const admittedPreviewFacts = (workId, pageKey) =>
    waterfallDomain.repository.previewFacts(workId, pageKey, { admitted: true });
  const hdFetcher = createHdFetcher({
    factsOf: admittedPreviewFacts,
    priority,
    clients: platformClient,
    session: usableSession,
    // 本地原图字节经 reveal.absolutePathOf 唯一路径构造点读盘（不另写 path.resolve）。
    readBytes: (relPath) => fs.promises.readFile(reveal.absolutePathOf(relPath)),
    pool: platformPool,
    detailChannel,
    runSite: platformClient.runSite,
  });
  const uiPrefs = createUiPrefs(db);
  // seq 104/1088：同账号作用域＋同 PID 页＋版本变化即失效；图片本身命中不再联网。
  const previewScope = () => {
    const uid = usableSession('P')?.accountUid;
    return uid == null ? '' : `P:${uid}`;
  };
  const versionOf = ({ workId, pageKey }) => previewVersionOf(admittedPreviewFacts(workId, pageKey));
  const previewCache = createPreviewCache({
    fetchPreview: hdFetcher.fetchPreview,
    fetchPrefetch: hdFetcher.fetchPrefetch,
    maxBytesOf: () => parseHdPreviewCacheMaxBytes(uiPrefs.get(HD_PREVIEW_CACHE_MAX_BYTES)),
    versionOf,
    store: dataDir ? createFilePreviewStore({ dir: path.join(dataDir, 'preview-cache') }) : null,
  });
  const detailQueue = createDetailQueue({
    fetchDetail: previewCache.get,
    readCached: args => previewCache.get(args, { cachedOnly: true }),
    diagnostics: perfDiagnostics,
  });
  const cover = dataDir
    ? createCoverWiring({
        listSelection: repo.listSelection,
        dataDir,
        db,
        waterfallDomain,
        reveal,
        clients: platformClient,
        runSite: platformClient.runSite,
        publishCover,
        pool: platformPool,
        isImportPending: importDomain?.isImportPending,
      })
    : null;
  if (cover) {
    coverConnection?.connect(cover.generator);
    const { busyCount, resume } = cover.generator;
    importDomain?.registerWorker({ busyCount, resume });
  }
  attachServerContext(perfDiagnostics, {
    crawlRepo,
    coverConnection,
    download,
    importDomain,
    migration,
    detailQueue,
  });
  return [
    {
      method: 'GET',
      path: '/api/health',
      handler: () => ({ status: 'ok' }),
    },
    {
      method: 'POST',
      path: '/api/perf/waterfall-ready',
      handler() {
        perfDiagnostics?.desktop('frame');
        return { ok: true };
      },
    },
    ...createIdentityRoutes({
      repo, db, library, platformClient, assignOwner: review.assignSplitOwner,
      publish: services.publishIdentity, discoverArtist: services.discoverArtist,
    }),
    // §5.1 POST /api/identify（seq 10 / seq 835）：单条输入同步一次检索，返回候选（C12）；
    // 作品/编号/标签类输入经平台客户端工厂取站点事实（与抓取域同一来源实现）。
    ...createIdentifyRoutes({
      repo, db, library, assignOwner: review.assignSplitOwner,
      publish: services.publishIdentity, baseUrl: services.identifyBaseUrl, clientFor: services.platformClient,
      discoverArtist: services.discoverArtist,
    }),
    ...createLibraryRoutes({ services: library }),
    // §5.1：画师侧栏只读取面（含账号健康状态归并、M4 社团混排）与 SSE 变更流。
    // 144（B12 已登记移交）：读取面不拼装主页 URL；platformBaseUrl 只供已存 cross_link 证据的主页核对，
    // 与 /api/identify 取同一平台 origin（config.platformBaseUrl）。
    ...createPanelRoutes({
      repo, health: health.repo, stream, societies,
      platformBaseUrl: services.identifyBaseUrl,
      readPanel: services.panelReader?.list,
      readCrawl: () => createArtistCrawlRead(db),
      readNewSite: () => createArtistNewSiteRead(db),
      otherSourceKeys: priority.availableSources,
      originOf: platformClient?.originOf,
      artistIdsForWork: library.repo.artistIdsForWork,
      folderPaths: () => {
        const root = library.pathConfig.root();
        const paths = createReveal({ libraryRoot: () => root });
        return new Map(library.repo.listFolders().map(row => [row.artist_id, paths.absolutePathOf(row.rel_path)]));
      },
    }),
    // B04 §5.1 日志端点（827/828/1104）：插于 createPanelRoutes 行后（§2.4）。
    ...createLogRoutes({ journal: logJournal, query: logQuery, diagnostics: logDiagnostics }),
    // B04 §5.1 POST /api/crawl/rescan（625/624）：经 rescan_queue 提交，无取消排队入口（627）。
    // M3 §5.1 GET /api/dashboard/ports·runtime（212—247/134/263/268）：取数唯一出处＝port-observer
    // 聚合视图，S04 只读纪律（§5.3）。
    ...createCrawlRoutes({
      queue: crawlQueue,
      isManaged: (artistId) => isManaged(repo.getFetchScope(artistId)),
      observer: portObserver,
    }),
    // B04 M4/M5 S04 只读面（任务内页 + 成果内页）：装配在 createDashboardServices 内，组合根只接线。
    ...createDashboardServices({
      db,
      repository: crawlRepo,
      listVersions: crawlVersions.listByWork,
      identity: repo,
      clock,
      onPrefUpdated: (key) => {
        if (key === MANAGED_BACKUP_KEEP_DAILY) backupDomain?.daily?.pruneExisting();
      },
    }),
    ...createAccountHealthRoutes({ services: health }),
    // §4：归属与审核 11 端点（M4）。
    ...createAttributionRoutes({ review, ai, societies }),
    // B02 平台域（§1.3 跨域调用点）：credentialKey 与 publish 注入 login.js（§2.4 / 812）；
    // connection＝815/816 ping 语义（M7，connection-state.js 唯一实现）。
    ...createPlatformRoutes({
      sitePorts: services.sitePorts,
      repo: platformRepo,
      galleryAccounts: services.galleryAccounts,
      login: platformLogin,
      accountsReady,
      connection: createConnectionState(),
      // 504：账号状态与 A02 读同一事实日志；无数据目录的装配没有该日志。
      lapseOf: dataDir ? createLapseOf(platformFactsFile(dataDir)) : undefined,
    }),
    ...(adapterRegistry ? createSourceRoutes({ registry: adapterRegistry }) : []),
    ...createSettingsRoutes({ priority, db, prefs: uiPrefs }),
    // B05 §5.1 瀑布流读模型端点（M1）：/api/waterfall*（含 M4 的标签中文映射端点；similarity/round 随 M5）；
    // 域装配在 createWaterfallDomain 内（§4.1），组合根只传域外依赖。
    ...createWaterfallRoutes({
      domain: waterfallDomain,
      reveal,
      drive: similarityDrive,
      cardStatesOf: download?.cardStatesOf,
      publishPanel: services.publishPanel,
    }),
    ...createDpyRoutes({ computation: dpyComputation, publishPanel: services.publishPanel }),
    // B05 M4 §5.1 预览端点（691/693/694/695/703）：/api/preview/hd（raw 字节）与 /api/preview/prefetch；
    // 插在瀑布流行后，取图/缓存语义在 preview/cache→hd，本层只做参数校验与响应写。
    ...createPreviewRoutes({
      cache: previewCache, detail: detailQueue, scopeOf: previewScope, versionOf,
      fetchPreview: hdFetcher.fetchPreview,
    }),
    // B05 §5.1 POST /api/exit（seq 109）：raw 路由，响应由生命周期路由自写。
    ...createLifecycleRoutes({
      stream,
      registerWorker: importDomain?.registerWorker,
      onExit: async () => {
        portObserver?.checkpointLastReliableWindows();
        // Keep login available if an exit cleanup step fails before the server stops.
        await importDomain?.shutdown();
        backupDomain?.daily?.stop();
        await platformLogin.shutdown();
        // seq 100/101/103：进程退出清空详情队列与临时字节缓存（不写盘、不跨重启重建）。
        detailQueue.clear();
        previewCache.clear();
      },
    }, hooks),
    // B09 第二段（seq 525/526）：杂图搜图批次与四区读面。域装配在 wiring/misc-search.js，
    // 本层只接线；三站来源由组合根注入，生产默认零外连。
    ...createMiscSearchRoutes({ miscSearch }),
    // B06 M1：单张/单页下载请求与运行面板、管理历史（无批量、无暂停/取消）。
    ...createDownloadRoutes({ service: download }),
    // B06 M4：无本地文件清单、手动补回与待确认处理（装配在 download.restore，见 wiring/restore-domain.js）。
    ...(download
      ? createRestoreRoutes({
          ...download.restore,
          artistNameOf: (artistId) => repo.currentName(artistId),
          // 503：只问既有缓存读不读得出，不触发生成或远程取图；清单顺序即卡片尝试顺序。
          ...(cover && { thumbnailVariantsOf: coverThumbnailVariantsOf(cover.cache) }),
          assertSaveOpen: () => library.pathConfig.gate.assertNotMigrating(),
        })
      : []),
    // B06 M3：普通封面长期缓存、按画师清理与按需排程。
    ...(cover
      ? createCoverRoutes({
          generator: cover.generator,
          viewItemsOf: waterfallDomain.view.itemsOf,
          cache: cover.cache,
          publishedPage: admittedPreviewFacts,
        })
      : []),
    // B07 M1：备份生成、列表、导出、只读校验、双份只读比对与待恢复申请。
    ...(backupDomain ? backupDomain.routes : []),
    ...(pendingArbitration ? createArbitrationRoutes({ queue: pendingArbitration }) : []),
    ...(importDomain?.routes ?? []),
    // B07 M3：图库迁移预检、启动与状态（517—520）。
    ...(migration?.routes ?? []),
    // B08 M1：通知卡、待归档清单与补源提醒暂缓；提供方接线在 wiring/notification-domain.js。
    ...createNotificationWiring({
      readFailures: services.panelReader?.failures,
      db, repo, review, crawlRepo, download, dpyRepository, platformRepo, dataDir, clock,
      faultNotices: health.faultNotices, publish: services.publishNotifications,
    }),
  ];
}
