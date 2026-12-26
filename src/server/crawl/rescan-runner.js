import { LIMITS } from '../platform/limits.js';
import { DEFAULT_RUNNING_TIMEOUT_MS } from './retry-policy.js';
import { QUEUED_PER_PORT, partitionSiteGroups } from './task-drain.js';

// 受控并发重扫执行器（626 等增量、631 FIFO、632 独立重试）。
// 与 task-drain 共用按站拆组（partitionSiteGroups）与每端口并发上限：单站繁忙或增量有积压时
// 仅暂缓该站，同画师其余空闲站点照常立即派发，且单站完成即经 siteDone 释放槽位。
export function createRescanRunner({
  repository,
  rounds,
  scheduler,
  accountsOf,
  executeTask,
  isImportPending,
  publishPanel,
  clock = Date.now,
  pixivCapacity = () => LIMITS.PORT_CANDIDATES.length,
  siteCapacity = () => 1,
  slots,
  reapStaleRunning = () => ({ tasks: [], rescans: [] }),
  runningTimeoutMs = DEFAULT_RUNNING_TIMEOUT_MS,
}) {
  const queuedPerPort = QUEUED_PER_PORT;
  const maxNoSite = 3;
  const postCatalogPerPort = 8;
  const maxPostCatalogCap = 48;
  const maxPostCatalogFor = (ports) => Math.min(maxPostCatalogCap, Math.max(postCatalogPerPort, ports * postCatalogPerPort));
  const claimPageSize = 24;
  // @state-holder crawl-rescan-runner — bounded in-flight rescan slots, active task tokens, per-sweep retry guard, and site-block wake state.
  const activeEntries = new Map();
  const activeArtists = new Set();
  const activeTaskTokens = new Map();
  const attemptedInCycle = new Set();
  let sweepPromise = null;
  let wake = null;
  let capacityEpoch = 0;
  let dirty = true;
  let hasDeferred = false;
  let blockingSites = new Set();
  let blockedByNoSite = false;
  let blockedArtists = new Set();

  function markDirty() {
    dirty = true;
    capacityEpoch += 1;
    wake?.();
  }

  function notifyCapacityFreed() {
    capacityEpoch += 1;
    wake?.();
  }

  function portsFor(site) {
    return site === 'P' ? pixivCapacity() : siteCapacity(site);
  }

  function rescanCountForSite(site) {
    let count = 0;
    for (const job of activeEntries.values()) {
      if (job.sites.has(site)) count += 1;
    }
    return count;
  }

  function postCatalogCountForSite(site) {
    let count = 0;
    for (const job of activeEntries.values()) {
      if (job.postCatalog.has(site)) count += 1;
    }
    return count;
  }

  function noSiteCount() {
    let count = 0;
    for (const job of activeEntries.values()) {
      if (job.sites.size === 0 && job.postCatalog.size === 0) count += 1;
    }
    return count;
  }

  function assessSite(site, cache) {
    if (cache?.has(site)) return cache.get(site);
    const ports = portsFor(site);
    let state;
    if (ports <= 0) {
      state = 'no_port';
    } else {
      const incActive = slots.incrementalActiveForSite(site);
      const resActive = rescanCountForSite(site);
      if (
        incActive + resActive >= ports * queuedPerPort ||
        postCatalogCountForSite(site) >= maxPostCatalogFor(ports) ||
        slots.hasIncrementalBacklog(site)
      ) {
        state = 'deferred';
      } else {
        state = 'available';
      }
    }
    cache?.set(site, state);
    return state;
  }

  function hasUnblockedSite(sites) {
    for (const site of sites) {
      if (assessSite(site) === 'available') return true;
    }
    return false;
  }

  function shouldScanNow() {
    if (dirty) return true;
    if (blockedByNoSite && noSiteCount() < maxNoSite) return true;
    for (const artistId of blockedArtists) {
      if (!activeArtists.has(artistId)) return true;
    }
    return hasUnblockedSite(blockingSites);
  }

  function assessCandidate(row, { respectAttempted = true, siteCache = null } = {}) {
    if (respectAttempted && attemptedInCycle.has(row.id)) return { ok: false, deferred: false };
    if (activeArtists.has(row.artist_id)) return { ok: false, deferred: true, reason: 'artist' };
    const accounts = accountsOf(row.artist_id);
    const pendingTask = repository.findPendingRescanTask?.(row.id) ?? null;
    const progress = pendingTask?.progress_json ? JSON.parse(pendingTask.progress_json) : {};
    const { groups, noPort, busy, deferred } = partitionSiteGroups(accounts, progress, {
      portsFor,
      isBusy: site => assessSite(site, siteCache) === 'deferred',
    });
    if (groups.size === 0 && noPort.length === 0 && busy.length === 0) {
      return noSiteCount() < maxNoSite
        ? { ok: true, deferred: false, plan: { accounts, pendingTask, groups, deferred, busy } }
        : { ok: false, deferred: true, reason: 'no_site' };
    }
    if (groups.size > 0) {
      return { ok: true, deferred: false, plan: { accounts, pendingTask, groups, deferred, busy } };
    }
    if (busy.length > 0) {
      return { ok: false, deferred: true, sites: busy };
    }
    return { ok: false, deferred: false, sites: noPort };
  }

  function onReclaimed(reclaimed) {
    let changed = false;
    for (const task of reclaimed.tasks ?? []) {
      const token = activeTaskTokens.get(task.id);
      if (token) {
        token.stale = true;
        token.abort.abort();
        activeTaskTokens.delete(task.id);
        changed = true;
      }
    }
    for (const row of reclaimed.rescans ?? []) {
      const job = activeEntries.get(row.id);
      if (job) {
        job.token.stale = true;
        job.token.abort.abort();
        activeEntries.delete(row.id);
        activeArtists.delete(job.artistId);
        changed = true;
      }
    }
    if (changed) markDirty();
  }

  async function executeRescanEntry(entry, job, plan) {
    const { token } = job;
    let task = null;
    try {
      if (plan?.pendingTask) {
        task = plan.pendingTask;
      } else {
        const round = rounds.openRescanRound();
        repository.recordRescanExecution(entry.id, round.id);
        task = scheduler.ensureTask({ roundId: round.id, artistId: entry.artist_id, scope: 'full_history' }).task;
      }
      if (token.stale) return 'stale';
      const running = repository.updateTask(task.id, { status: 'running', updatedAt: clock() });
      activeTaskTokens.set(task.id, token);
      publishPanel?.({ kind: 'crawl-status', artistId: task.artist_id });
      const accounts = plan?.accounts ?? accountsOf(entry.artist_id);
      const siteDone = (site) => {
        if (token.stale) return;
        if (job.sites.delete(site)) {
          job.postCatalog.add(site);
          notifyCapacityFreed();
        }
      };
      await executeTask(
        running,
        entry.id,
        accounts,
        siteDone,
        plan?.groups,
        plan?.deferred,
        undefined,
        () => token.stale,
        token.abort.signal,
      );
      if (token.stale) return 'stale';
      const settled = repository.getTask(task.id);
      if (settled.status === 'queued') {
        repository.updateRescan(entry.id, { status: 'queued', now: clock() });
        return 'partial';
      }
      if (settled.status !== 'done' && settled.status !== 'failed_terminal') {
        repository.updateRescan(entry.id, { status: 'failed_retryable', now: clock() });
      }
      return settled.status;
    } catch {
      if (token.stale) return 'stale';
      if (task && repository.getTask(task.id).status === 'failed_terminal') return 'failed_terminal';
      repository.updateRescan(entry.id, { status: 'failed_retryable', now: clock() });
      return 'failed_retryable';
    } finally {
      if (task && activeTaskTokens.get(task.id) === token) activeTaskTokens.delete(task.id);
    }
  }

  async function runEntry(entry, plan) {
    const token = { stale: false, abort: new AbortController() };
    const sites = new Set(plan?.groups?.keys() ?? []);
    const job = { artistId: entry.artist_id, sites, postCatalog: new Set(), token };
    activeEntries.set(entry.id, job);
    activeArtists.add(entry.artist_id);
    try {
      let currentPlan = plan;
      for (let attempt = 0; !token.stale; attempt++) {
        const outcome = await executeRescanEntry(entry, job, currentPlan);
        if (token.stale) break;
        if (outcome === 'partial') {
          for (const site of currentPlan?.deferred ?? []) blockingSites.add(site);
          if (currentPlan?.busy?.length) hasDeferred = true;
          markDirty();
          break;
        }
        if (repository.getRescan(entry.id).status !== 'failed_retryable') break;
        if (attempt || isImportPending()) {
          attemptedInCycle.add(entry.id);
          repository.updateRescan(entry.id, { status: 'queued', now: clock() });
          break;
        }
        job.sites = new Set(currentPlan?.groups?.keys() ?? []);
        job.postCatalog = new Set();
        currentPlan = currentPlan ? { ...currentPlan, pendingTask: null } : null;
        repository.updateRescan(entry.id, { status: 'running', now: clock() });
      }
      if (!token.stale) publishPanel?.({ kind: 'crawl-status', artistId: entry.artist_id });
    } finally {
      if (activeEntries.get(entry.id) === job) {
        activeEntries.delete(entry.id);
        activeArtists.delete(entry.artist_id);
      }
      notifyCapacityFreed();
    }
  }

  function nextRunningDeadlineMs() {
    if (!activeEntries.size || !Number.isFinite(runningTimeoutMs) || runningTimeoutMs <= 0) return null;
    const now = clock();
    let soonest = runningTimeoutMs;
    for (const id of activeEntries.keys()) {
      const row = repository.getRescan(id);
      if (!row || row.status !== 'running') continue;
      const remaining = (row.updated_at + runningTimeoutMs) - now;
      if (remaining < soonest) soonest = remaining;
    }
    return Math.max(1, soonest);
  }

  async function runSweep() {
    const unsubscribe = slots.subscribe(() => {
      if (!slots.isDrainActive()) dirty = true;
      notifyCapacityFreed();
    });
    try {
      for (;;) {
        const reclaimed = reapStaleRunning();
        if (reclaimed?.tasks?.length || reclaimed?.rescans?.length) dirty = true;

        if (!isImportPending() && shouldScanNow()) {
          dirty = false;
          let deferredForCapacity = false;
          const nextBlockingSites = new Set();
          let nextBlockedNoSite = false;
          const nextBlockedArtists = new Set();
          let unselectedAfterId = 0;
          const checkedSelectedIds = new Set();
          let scanInterrupted = false;

          while (!isImportPending()) {
            const startEpoch = capacityEpoch;
            let claimedEntry = null;
            let chosenPlan = null;
            let yieldedInUnselected = false;
            const cursor = {
              bucket: 1,
              afterId: 0,
              unselectedAfterId,
              skipIds: checkedSelectedIds,
              hasMore: false,
            };

            const checkRow = (siteCache, isSelectedBucket) => (row) => {
              const verdict = assessCandidate(row, { siteCache });
              if (verdict.ok) {
                chosenPlan = verdict.plan;
                return true;
              }
              if (verdict.deferred) deferredForCapacity = true;
              if (verdict.sites) for (const site of verdict.sites) nextBlockingSites.add(site);
              if (verdict.reason === 'no_site') nextBlockedNoSite = true;
              if (verdict.reason === 'artist') nextBlockedArtists.add(row.artist_id);
              if (isSelectedBucket()) checkedSelectedIds.add(row.id);
              return false;
            };

            const scanCapacityUnblocked = () =>
              dirty ||
              (nextBlockedNoSite && noSiteCount() < maxNoSite) ||
              (capacityEpoch !== startEpoch && hasUnblockedSite(nextBlockingSites));

            for (;;) {
              const siteCache = new Map();
              const entry = repository.claimNextRescan(undefined, {
                now: clock(),
                cursor,
                pageSize: claimPageSize,
                eligible: checkRow(siteCache, () => cursor.bucket === 1),
              });
              if (entry) {
                claimedEntry = entry;
                unselectedAfterId = cursor.unselectedAfterId ?? unselectedAfterId;
                break;
              }
              if (!cursor.hasMore) {
                if (yieldedInUnselected && !dirty && !isImportPending()) {
                  const lateCursor = {
                    bucket: 1,
                    afterId: 0,
                    onlySelected: true,
                    skipIds: checkedSelectedIds,
                    hasMore: false,
                  };
                  for (;;) {
                    const lateEntry = repository.claimNextRescan(undefined, {
                      now: clock(),
                      cursor: lateCursor,
                      pageSize: claimPageSize,
                      eligible: checkRow(new Map(), () => true),
                    });
                    if (lateEntry) {
                      claimedEntry = lateEntry;
                      break;
                    }
                    if (!lateCursor.hasMore) break;
                    await new Promise(setImmediate);
                    if (isImportPending() || scanCapacityUnblocked()) {
                      scanInterrupted = true;
                      break;
                    }
                  }
                }
                break;
              }
              if (cursor.bucket === 0) yieldedInUnselected = true;
              await new Promise(setImmediate);
              if (isImportPending()) {
                scanInterrupted = true;
                break;
              }
              if (scanCapacityUnblocked()) {
                scanInterrupted = true;
                break;
              }
            }

            if (scanInterrupted) {
              dirty = true;
              break;
            }
            if (!claimedEntry) break;
            void runEntry(claimedEntry, chosenPlan);
            await new Promise(setImmediate);
            if (scanCapacityUnblocked()) {
              dirty = true;
              scanInterrupted = true;
              break;
            }
          }

          if (!scanInterrupted && !isImportPending()) {
            blockingSites = nextBlockingSites;
            blockedByNoSite = nextBlockedNoSite;
            blockedArtists = nextBlockedArtists;
            hasDeferred = deferredForCapacity;
          } else if (scanInterrupted && !isImportPending()) {
            continue;
          }
        }

        const waitForDrain = hasDeferred && slots.isDrainActive() && !isImportPending();
        if (!activeEntries.size && !waitForDrain) return;
        const changed = Promise.withResolvers();
        wake = () => changed.resolve();
        const waitMs = nextRunningDeadlineMs();
        const timer = waitMs != null ? setTimeout(() => changed.resolve(), waitMs) : null;
        timer?.unref?.();
        try {
          await changed.promise;
        } finally {
          if (timer) clearTimeout(timer);
          wake = null;
        }
      }
    } finally {
      unsubscribe();
      wake = null;
    }
  }

  async function enqueueRescan(artistId) {
    if (isImportPending()) return;
    if (artistId != null) {
      let chosenPlan = null;
      let sawCandidate = false;
      let deferred = false;
      let deferredSites = null;
      let deferredReason = null;
      const entry = repository.claimNextRescan(artistId, {
        now: clock(),
        eligible: (row) => {
          sawCandidate = true;
          const verdict = assessCandidate(row, { respectAttempted: false });
          if (verdict.ok) {
            chosenPlan = verdict.plan;
            return true;
          }
          if (verdict.deferred) deferred = true;
          if (verdict.sites) deferredSites = verdict.sites;
          if (verdict.reason) deferredReason = verdict.reason;
          return false;
        },
      });
      if (entry) {
        await runEntry(entry, chosenPlan);
      } else if (sawCandidate) {
        if (deferred) hasDeferred = true;
        if (deferredSites) for (const site of deferredSites) blockingSites.add(site);
        if (deferredReason === 'no_site') blockedByNoSite = true;
        if (deferredReason === 'artist') blockedArtists.add(artistId);
        wake?.();
      }
      return;
    }
    if (sweepPromise) {
      markDirty();
      return sweepPromise;
    }
    dirty = true;
    if (!slots.isDrainActive()) attemptedInCycle.clear();
    const running = (async () => {
      try {
        await runSweep();
      } finally {
        if (sweepPromise === running) sweepPromise = null;
        if (!slots.isDrainActive()) attemptedInCycle.clear();
      }
    })();
    sweepPromise = running;
    return sweepPromise;
  }

  return {
    enqueueRescan,
    onReclaimed,
  };
}
