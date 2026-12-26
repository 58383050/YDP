// 下载域生产装配（组合根默认依赖）：真实出网通道（platform/http-get 唯一出网点）、
// 真实定时器、本进程运行批次、卡片身份解析器（瀑布流读面 + 平台适配器既有导出）。
// 移走本文件只失去 createDownloadDomain 这一默认装配，service.js 仍可脱离生产依赖测试。
import { createDownloadUnitService } from './service.js';
import { createDownloadWorker } from './worker.js';
import { createDownloadRepository } from './repository.js';
import { createDownloadReadModel } from './read-model.js';
import { createProgressBoard } from './progress.js';
import { createDeferredRequests } from './deferred-request.js';
import { createHttpTransfer } from './transfer.js';
import { createOriginalSink } from './writer.js';
import { assertOriginalAdmission, assertOriginalFileAdmission } from './size-admission.js';
import { archiveArtistName } from '../identity/names.js';
import { createCardResolver } from './card-resolver.js';
import { createLocalPlacement } from './local-placement.js';
import { createRedownload } from './redownload.js';
import { freeNameOf } from './occupancy.js';
import { createPriorityResolver } from '../platform/priority.js';
import { usableSession } from '../platform/sessions.js';
import { createVersions, latestVersionRows } from '../platform/works/versions.js';
import { createContentKeyBackfill } from '../platform/works/content-key-backfill.js';
import { createDedupStore } from '../similarity/dedup-store.js';
import { buildDedupComponents, usablePlatformsOf } from '../similarity/dedup-sets.js';
import { clusterKey } from '../similarity/cluster.js';
import { downloadSourceOf } from './source-of.js';
import { createAttributionFacts } from '../attribution/ownership.js';

export function createDownloadDomain({
  db,
  library,
  identityRepo,
  waterfallOf,
  clients,
  clock,
  headersOf,
  concurrency,
  pending,
  transfer: transferOverride,
  workStatus = null,
  withEgress = null,
  onDeferredAdmitted = () => {},
  publish = () => {},
  isImportPending,
  registerImportActivity,
  pool = null,
  attributionRepo = null,
  creditOwner,
}) {
  // 708：卡片身份 → 已发布卡片；只调瀑布流读面既有导出，不新开查询面。
  function releasedCardOf(workId, pageKey) {
    return waterfallOf().cardsOf({ workId }).find(entry => entry.workId === workId && entry.pageKey === pageKey);
  }

  const runEpoch = clock();
  const repo = createDownloadRepository(db, publish);
  // 479①：可信社团归属作品的归档目标（唯一实现在 attribution/ownership）；未注入仓储＝旧行为。
  const attributionFacts = attributionRepo ? createAttributionFacts({ attributionRepo, identityRepo }) : null;
  const versions = createVersions(db);
  const dedupStore = createDedupStore(db, { clock });
  const contentKeyBackfill = createContentKeyBackfill(db, { clock, dedupStore });
  const sourcesByWorkStmt = db.prepare('SELECT source, source_pid AS sourcePid, status FROM work_source WHERE work_id = ?');

  function dedupPeersOf({ artistId, workId, pageKey }) {
    const links = dedupStore.listActiveLinks(artistId);
    if (!links.length) return [];
    const normPage = pageKey == null || pageKey === '' ? null : String(pageKey);
    const selfKey = clusterKey({ workId, pageKey: normPage });
    const pageMeta = new Map([[selfKey, { workId, pageKey: normPage }]]);
    let touched = false;
    for (const link of links) {
      const aKey = clusterKey({ workId: link.workId, pageKey: link.pageKey });
      const bKey = clusterKey({ workId: link.peerWorkId, pageKey: link.peerPageKey });
      pageMeta.set(aKey, { workId: link.workId, pageKey: link.pageKey ?? null });
      pageMeta.set(bKey, { workId: link.peerWorkId, pageKey: link.peerPageKey ?? null });
      if (aKey === selfKey || bKey === selfKey) touched = true;
    }
    if (!touched) return [];
    const versionCache = new Map();
    const sourceCache = new Map();
    const versionsOf = (id) => {
      if (!versionCache.has(id)) versionCache.set(id, versions.versionRows(id));
      return versionCache.get(id);
    };
    const sourcesOf = (id) => {
      if (!sourceCache.has(id)) sourceCache.set(id, sourcesByWorkStmt.all(id));
      return sourceCache.get(id);
    };
    const { componentOf } = buildDedupComponents({
      keys: [...pageMeta.keys()],
      platformsOf: (key) => {
        const meta = pageMeta.get(key);
        const rows = versionsOf(meta.workId).filter((r) => (r.pageKey ?? null) === meta.pageKey);
        const allSources = sourcesOf(meta.workId);
        const scoped = rows.length
          ? allSources.filter((s) => rows.some((r) => r.source === s.source && String(r.sourcePid) === String(s.sourcePid)))
          : allSources;
        return usablePlatformsOf(scoped.length ? scoped : allSources);
      },
      links,
    });
    const comp = componentOf(selfKey);
    if (!comp || comp.size <= 1) return [];
    const peers = [];
    for (const key of comp) {
      if (key === selfKey) continue;
      const meta = pageMeta.get(key);
      const current = latestVersionRows(versionsOf(meta.workId).filter((r) => (r.pageKey ?? null) === meta.pageKey));
      peers.push({
        workId: meta.workId,
        pageKey: meta.pageKey,
        versionIds: current.map((r) => r.id).filter((id) => id != null),
        contentKeys: current.map((r) => r.contentKey).filter(Boolean),
      });
    }
    return peers;
  }
  const progress = createProgressBoard({ clock, notify: publish });
  const readModel = createDownloadReadModel({ repo, runEpoch, progressOf: progress.of });
  let wake = () => {};
  let deferred = null;
  const timers = new Set();
  const schedule = (fn, ms) => {
    const handle = setTimeout(() => {
      timers.delete(handle);
      fn();
    }, ms);
    timers.add(handle);
    return handle;
  };
  const service = createDownloadUnitService({
    repo,
    libraryRepo: library.repo,
    rootOf: () => library.pathConfig.root(),
    resolveCard: createCardResolver({
      cardOf: releasedCardOf,
      saveHeld: isImportPending,
      placeLocal: createLocalPlacement({ library, versions, repo, publish }),
      creditOwner,
      priority: createPriorityResolver(db),
      clients,
      session: usableSession,
      artistNameOf: (artistId) => archiveArtistName(identityRepo, artistId),
      versionIdOf: ({ workId, source, sourcePid, pageKey }) =>
      versions.versionIdBefore({ workId, source, sourcePid, pageKey }),
      versionIdOfResponse: ({ workId, source, sourcePid, pageKey, width, height }) =>
        versions.versionIdOfResponse({ workId, source, sourcePid, pageKey, width, height }),
      workStatus,
      withEgress,
    }),
    clock,
    runEpoch,
    // 无内容键原图的版本事实＝当前版本行 id（与读面同一 latestVersionRows），
    // 完成跳过、队列去重与本地文件归属都以它为准。
    versionIdOf: ({ workId, source, sourcePid, pageKey }) =>
      versions.versionIdBefore({ workId, source, sourcePid, pageKey }),
    dedupPeersOf,
    wake: () => wake(),
    onDeferredAdmitted,
    deferred: {
      release: (c) => {
        if (deferred.release(c)) pending.onTaskSettled?.();
      },
      hold: (c) => deferred.hold(c),
    },
    archiveFolderOf: (card) => attributionFacts?.archiveFolderOfCard(card) ?? null,
  });
  deferred = createDeferredRequests({
    repo,
    schedule,
    request: service.retryDeferred,
    isImportPending,
  });
  const transfer = transferOverride ?? createHttpTransfer({
    headersOf,
    openSink: (task) =>
      createOriginalSink({ root: library.pathConfig.root(), relPath: task.target_rel_path, angle: task.angle ?? 0 }),
    verifyStreamed: assertOriginalFileAdmission,
    onProgress: progress.report,
    pool,
    runSite: clients.runSite,
    accountUidOf: task => (task.source ?? downloadSourceOf(task.url)) === 'p' ? null : undefined,
  });
  let runningDownloads;
  const runner = createDownloadWorker({
    repo,
    rootOf: () => library.pathConfig.root(),
    libraryRepo: library.repo,
    transfer,
    verifyOriginal: assertOriginalAdmission,
    schedule,
    clock,
    runEpoch,
    concurrency,
    onProgressClear: progress.clear,
    onUnreadable: pending.intake,
    onTaskSettled: () => pending.onTaskSettled?.(),
    onContentKeyBackfill: (task, written) => {
      if (!task.lossy && written?.contentKey) {
        contentKeyBackfill.backfill({
          versionId: task.version_id,
          workId: task.work_id,
          source: task.source,
          sourcePid: task.source_pid,
          pageKey: task.page_key,
          contentKey: written.contentKey,
          artistId: task.artist_id,
          lossy: task.lossy,
        });
      }
    },
    isImportPending,
    observeActivity: count => { runningDownloads = count; },
    cooldownRemaining: (port) => (pool == null ? 0 : pool.cooldownRemaining(port)),
  });
  wake = runner.wake;
  registerImportActivity?.({
    busyCount: () => runningDownloads() + deferred.busyCount(),
    resume() {
      runner.wake();
      deferred.resume();
    },
  });
  return {
    requestCard: service.requestCard,
    freeNameFor: (relPath) =>
      freeNameOf({ root: library.pathConfig.root(), relPath, repo, libraryRepo: library.repo }),
    isMemberInFlight: (member) => repo.isMemberInFlight(member),
    completeTask: (taskId, meta) => repo.completeConfirmed(taskId, { ...meta, runEpoch }),
    start() {
      runner.start();
      deferred.resume();
    },
    stop() {
      deferred.stop();
      for (const handle of timers) clearTimeout(handle);
      timers.clear();
    },
    stopTask: (taskId) => {
      const stopped = repo.abortTask(Number(taskId), clock());
      runner.stop(Number(taskId));
      pending.onTaskSettled?.();
      return { stopped };
    },
    abortForArtist: (artistId) => {
      pending.discardForArtist(artistId);
      const aborted = repo.abortForArtist(artistId, clock());
      pending.onTaskSettled?.();
      return { aborted };
    },
    panel: readModel.panel,
    history: readModel.history,
    cardStatesOf: readModel.cardStatesOf,
    redownload: createRedownload({
      cardsOf: (artistId) => waterfallOf().cardsOf(artistId),
      requestCard: service.requestCard,
    }),
  };
}
