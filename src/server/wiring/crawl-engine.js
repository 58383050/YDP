import { createEngine } from '../crawl/engine.js';
import { createGates } from '../crawl/gates.js';
import { createVisitAdmission } from '../platform/works/metadata.js';
import { createNewSiteSimilarityGate } from '../similarity/new-site-gate.js';

// 唯一 engine（B04 欠账）：恢复＝register() 后 runTasks()，进页＝提交后 enqueueRescan()，
// 结算＝runTasks 内 afterTask；pairs 属 @B06 接缝，未就位如实返回不可用。
export function createCrawlEngineWiring({
  db,
  crawlRepo,
  crawlRounds,
  crawlScheduler,
  crawlQueue,
  clock,
  onTags,
  accountRecordsOf,
  authorizationOf,
  pixivCapacity,
  siteCapacity,
  accountsOf,
  isImportPending,
  coverProvider,
  similarity,
  onArtistProgress,
  publishPanel,
  publishCrawl,
  publishWaterfall,
  perfDiagnostics = null,
}) {
  let panelNewSiteTimer = null;
  let pendingNewSite = null;
  function notifyNewSiteReleased({ artistIds, releasedAt }) {
    publishWaterfall?.({ kind: 'new-site-released', artistIds, releasedAt });
    if (!publishPanel) return;
    if (!pendingNewSite) {
      pendingNewSite = { artistIds: new Set(artistIds), releasedAt };
    } else {
      for (const id of artistIds) pendingNewSite.artistIds.add(id);
      pendingNewSite.releasedAt = Math.max(pendingNewSite.releasedAt, releasedAt);
    }
    if (panelNewSiteTimer) return;
    panelNewSiteTimer = setTimeout(() => {
      panelNewSiteTimer = null;
      const batch = pendingNewSite;
      pendingNewSite = null;
      if (batch) publishPanel({ kind: 'new-site-released', artistIds: [...batch.artistIds], releasedAt: batch.releasedAt });
    }, 300);
    panelNewSiteTimer.unref?.();
  }

  const newSiteGate = createNewSiteSimilarityGate({ db });
  const verifyNewSiteWorks = newSiteGate.listIncompleteWorkIds;

  const admission = createVisitAdmission(db, { now: clock, onTags });
  const engine = createEngine({
    repository: crawlRepo,
    rounds: crawlRounds,
    scheduler: crawlScheduler,
    gates: createGates({
      repository: crawlRepo,
      clock,
      onArtistProgress,
      onNewSiteReleased: notifyNewSiteReleased,
      verifyNewSiteWorks,
    }),
    verifyNewSiteWorks,
    onArtistProgress,
    admission: {
      admitSourceRecord: (record, options) => crawlRepo.enqueueWrite(() =>
        admission.admitSourceRecord(record, options)),
    },
    fetchRecords: accountRecordsOf,
    authorization: () => authorizationOf(),
    pixivCapacity,
    siteCapacity,
    accountsOf,
    pairs: {
      cover: async ({ workId, pageKey }) => {
        const fact = await coverProvider?.coverOf({ workId, pageKey });
        return { ok: fact?.coverState === 'available', pending: fact?.coverState === 'pending' };
      },
      similarity: (ref) => coverProvider?.isConnected() ? similarity?.(ref) : null,
    },
    clock,
    isImportPending,
    publishPanel,
    publishCrawl,
  });

  perfDiagnostics?.registerContextProvider?.('crawlEngine', () => ({
    hasPortWaiters: engine.hasPortWaiters(),
  }));

  const runWith = (name, detail, fn) => (
    perfDiagnostics?.runInContext
      ? perfDiagnostics.runInContext({ kind: 'task', name, detail }, fn)
      : fn()
  );

  // @state-holder crawl-engine-tracked-loops — deduplicates singleton drain/rescan promises in perfDiagnostics.
  let activeDrain = null;
  let activePump = null;
  const trackSingleton = (name, start, getActive, setActive) => {
    const existing = getActive();
    if (existing) {
      Promise.resolve(start()).catch(() => {});
      return existing;
    }
    const promise = start();
    setActive(promise);
    const tracked = runWith(name, null, () => promise);
    if (promise && typeof promise.finally === 'function') {
      promise.finally(() => { if (getActive() === promise) setActive(null); });
    } else {
      setActive(null);
    }
    return tracked;
  };

  // 认领同步落 running，后续提交可立即唤醒其他站点。
  const pump = () => trackSingleton('crawl.rescan_pump', () => engine.enqueueRescan(), () => activePump, (p) => { activePump = p; })
    .catch(err => console.error('rescan run failed', err));

  // 进页链：crawlQueue.submit 仍是唯一提交路径，提交后触发执行。
  const rescanQueue = {
    submit(artistId) {
      const result = crawlQueue.submit(artistId);
      perfDiagnostics?.scheduleEvent?.('rescan', 'submit', { artistId, merged: result?.merged === true });
      publishPanel?.({ kind: 'crawl-status', artistId });
      pump();
      return result;
    },
  };

  function onCoverReady(detail) {
    return runWith('crawl.cover_ready', { workId: detail?.workId ?? null }, () => engine.onCoverReady(detail))
      .catch((error) => console.error('crawl cover recovery failed', error));
  }

  const runTasks = () => Promise.all([
    trackSingleton('crawl.run_tasks', () => engine.runTasks(), () => activeDrain, (p) => { activeDrain = p; }),
    pump(),
  ]);
  return { engine, rescanQueue, runTasks, onCoverReady };
}
