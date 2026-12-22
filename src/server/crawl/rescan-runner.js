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
  // @state-holder crawl-rescan-runner — bounded in-flight rescan slots, active task tokens, and per-sweep retry guard.
  const activeEntries = new Map();
  const activeArtists = new Set();
  const activeTaskTokens = new Map();
  const attemptedInCycle = new Set();
  let sweepPromise = null;
  let wake = null;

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

  function assessCandidate(row, { respectAttempted = true } = {}) {
    if (respectAttempted && attemptedInCycle.has(row.id)) return { ok: false, deferred: false };
    if (activeArtists.has(row.artist_id)) return { ok: false, deferred: true };
    const sites = sitesOf(row.artist_id);
    if (sites.size === 0) {
      return noSiteCount() < maxNoSite
        ? { ok: true, deferred: false, sites }
        : { ok: false, deferred: true };
    }
    for (const site of sites) {
      const ports = portsFor(site);
      if (ports <= 0) return { ok: false, deferred: false };
      if (slots.hasIncrementalBacklog(site)) return { ok: false, deferred: true };
      const incActive = slots.incrementalActiveForSite(site);
      const resActive = rescanCountForSite(site);
      if (incActive + resActive >= ports * queuedPerPort || resActive >= ports * rescanPerPort) {
        return { ok: false, deferred: true };
      }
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
    if (changed) wake?.();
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
    const unsubscribe = slots.subscribe(() => wake?.());
    try {
      for (;;) {
        reapStaleRunning();
        let deferredForCapacity = false;
        while (!isImportPending()) {
          let chosenSites = null;
          const entry = repository.claimNextRescan(undefined, {
            now: clock(),
            eligible: (row) => {
              const verdict = assessCandidate(row);
              if (verdict.ok) {
                chosenSites = verdict.sites;
                return true;
              }
              if (verdict.deferred) deferredForCapacity = true;
              return false;
            },
          });
          if (!entry) break;
          void runEntry(entry, chosenSites ?? sitesOf(entry.artist_id));
          await new Promise(setImmediate);
        }
        const waitForDrain = deferredForCapacity && slots.isDrainActive() && !isImportPending();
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
      const entry = repository.claimNextRescan(artistId, {
        now: clock(),
        eligible: (row) => {
          const verdict = assessCandidate(row, { respectAttempted: false });
          if (verdict.ok) {
            chosenSites = verdict.sites;
            return true;
          }
          return false;
        },
      });
      if (entry) {
        await runEntry(entry, chosenSites ?? sitesOf(entry.artist_id));
      } else {
        wake?.();
      }
      return;
    }
    if (sweepPromise) {
      wake?.();
      return sweepPromise;
    }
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
