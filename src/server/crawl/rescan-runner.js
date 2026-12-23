import { LIMITS } from '../platform/limits.js';
import { DEFAULT_RUNNING_TIMEOUT_MS } from './retry-policy.js';

// 受控并发重扫执行器（626 等增量、631 FIFO、632 独立重试）。
// 与 task-drain 共享站点并发上限与增量优先调度：增量有待排/占满时后台 full-rescan 让位，
// 有空闲配额时按有界并发补位，不再一次性将全部 rescan_queue 置为 running。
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
  const queuedPerPort = 3;
  const rescanPerPort = 2;
  const maxNoSite = 3;
  const claimPageSize = 24;
  // @state-holder crawl-rescan-runner — bounded in-flight rescan slots, active task tokens, per-sweep retry guard, and site-block wake state.
  const activeEntries = new Map();
  const activeArtists = new Set();
  const activeTaskTokens = new Map();
  const attemptedInCycle = new Set();
  let sweepPromise = null;
  let wake = null;
  let dirty = true;
  let hasDeferred = false;
  let blockingSites = new Set();
  let blockedByNoSite = false;
  let blockedArtists = new Set();

  function markDirty() {
    dirty = true;
    wake?.();
  }

  function portsFor(site) {
    return site === 'P' ? pixivCapacity() : siteCapacity(site);
  }

  function sitesOf(artistId) {
    const sites = new Set();
    for (const account of accountsOf(artistId)) {
      if (account.status !== 'archived') sites.add(account.platform);
    }
    return sites;
  }

  function rescanCountForSite(site) {
    let count = 0;
    for (const job of activeEntries.values()) {
      if (job.sites.has(site)) count += 1;
    }
    return count;
  }

  function noSiteCount() {
    let count = 0;
    for (const job of activeEntries.values()) {
      if (job.sites.size === 0) count += 1;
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
      if (incActive + resActive >= ports * queuedPerPort || resActive >= ports * rescanPerPort) {
        state = 'deferred';
      } else if (slots.hasIncrementalBacklog(site)) {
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
    const sites = sitesOf(row.artist_id);
    if (sites.size === 0) {
      return noSiteCount() < maxNoSite
        ? { ok: true, deferred: false, sites }
        : { ok: false, deferred: true, reason: 'no_site' };
    }
    for (const site of sites) {
      const state = assessSite(site, siteCache);
      if (state === 'no_port') return { ok: false, deferred: false, site };
      if (state === 'deferred') return { ok: false, deferred: true, site };
    }
    return { ok: true, deferred: false, sites };
  }

  function onReclaimed(reclaimed) {
    let changed = false;
    for (const task of reclaimed.tasks ?? []) {
      const token = activeTaskTokens.get(task.id);
      if (token) {
        token.stale = true;
        activeTaskTokens.delete(task.id);
        changed = true;
      }
    }
    for (const row of reclaimed.rescans ?? []) {
      const job = activeEntries.get(row.id);
      if (job) {
        job.token.stale = true;
        activeEntries.delete(row.id);
        activeArtists.delete(job.artistId);
        changed = true;
      }
    }
    if (changed) markDirty();
  }

  async function executeRescanEntry(entry, token) {
    let task = null;
    try {
      const round = rounds.openRescanRound();
      repository.recordRescanExecution(entry.id, round.id);
      task = scheduler.ensureTask({ roundId: round.id, artistId: entry.artist_id, scope: 'full_history' }).task;
      if (token.stale) return;
      const running = repository.updateTask(task.id, { status: 'running', updatedAt: clock() });
      activeTaskTokens.set(task.id, token);
      publishPanel?.({ kind: 'crawl-status', artistId: task.artist_id });
      await executeTask(running, entry.id, undefined, undefined, undefined, undefined, undefined, () => token.stale);
      if (token.stale) return;
      const settled = repository.getTask(task.id);
      if (settled.status !== 'done' && settled.status !== 'failed_terminal') {
        repository.updateRescan(entry.id, { status: 'failed_retryable', now: clock() });
      }
    } catch {
      if (token.stale) return;
      if (task && repository.getTask(task.id).status === 'failed_terminal') return;
      repository.updateRescan(entry.id, { status: 'failed_retryable', now: clock() });
    } finally {
      if (task && activeTaskTokens.get(task.id) === token) activeTaskTokens.delete(task.id);
    }
  }

  async function runEntry(entry, sites) {
    const token = { stale: false };
    const job = { artistId: entry.artist_id, sites, token };
    activeEntries.set(entry.id, job);
    activeArtists.add(entry.artist_id);
    try {
      for (let attempt = 0; !token.stale; attempt++) {
        await executeRescanEntry(entry, token);
        if (token.stale) break;
        if (repository.getRescan(entry.id).status !== 'failed_retryable') break;
        if (attempt || isImportPending()) {
          attemptedInCycle.add(entry.id);
          repository.updateRescan(entry.id, { status: 'queued', now: clock() });
          break;
        }
        repository.updateRescan(entry.id, { status: 'running', now: clock() });
      }
      if (!token.stale) publishPanel?.({ kind: 'crawl-status', artistId: entry.artist_id });
    } finally {
      if (activeEntries.get(entry.id) === job) {
        activeEntries.delete(entry.id);
        activeArtists.delete(entry.artist_id);
      }
      slots.notifyChange();
      wake?.();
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
    let slotsEpoch = 0;
    const unsubscribe = slots.subscribe(() => {
      if (!slots.isDrainActive()) dirty = true;
      slotsEpoch += 1;
      wake?.();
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
            const startEpoch = slotsEpoch;
            let claimedEntry = null;
            let chosenSites = null;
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
                chosenSites = verdict.sites;
                return true;
              }
              if (verdict.deferred) deferredForCapacity = true;
              if (verdict.site) nextBlockingSites.add(verdict.site);
              if (verdict.reason === 'no_site') nextBlockedNoSite = true;
              if (verdict.reason === 'artist') nextBlockedArtists.add(row.artist_id);
              if (isSelectedBucket()) checkedSelectedIds.add(row.id);
              return false;
            };

            const scanCapacityUnblocked = () =>
              dirty ||
              (nextBlockedNoSite && noSiteCount() < maxNoSite) ||
              (slotsEpoch !== startEpoch && hasUnblockedSite(nextBlockingSites));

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
            void runEntry(claimedEntry, chosenSites ?? sitesOf(claimedEntry.artist_id));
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
      let chosenSites = null;
      let sawCandidate = false;
      let deferred = false;
      let deferredSite = null;
      let deferredReason = null;
      const entry = repository.claimNextRescan(artistId, {
        now: clock(),
        eligible: (row) => {
          sawCandidate = true;
          const verdict = assessCandidate(row, { respectAttempted: false });
          if (verdict.ok) {
            chosenSites = verdict.sites;
            return true;
          }
          if (verdict.deferred) deferred = true;
          if (verdict.site) deferredSite = verdict.site;
          if (verdict.reason) deferredReason = verdict.reason;
          return false;
        },
      });
      if (entry) {
        await runEntry(entry, chosenSites ?? sitesOf(entry.artist_id));
      } else if (sawCandidate) {
        if (deferred) hasDeferred = true;
        if (deferredSite) blockingSites.add(deferredSite);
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
