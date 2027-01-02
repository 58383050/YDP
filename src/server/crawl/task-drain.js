import { LIMITS } from '../platform/limits.js';
import { progressFactKey } from './source-progress.js';
import {
  DEFAULT_MAX_AUTO_RETRIES,
  DEFAULT_RETRY_BASE_MS,
  DEFAULT_RETRY_MAX_MS,
  DEFAULT_RUNNING_TIMEOUT_MS,
  evaluateRetry,
} from './retry-policy.js';

export const QUEUED_PER_PORT = 3;
// 问题：目录抓取完成调用 onCatalogFetched 释放 admitting 槽位后，任务仍留在 active 等待封面与相似度落库，
// 原先 task-drain 无 post-catalog 上限，导致数百个 running 任务滚雪球拖垮事件循环与堆内存。
export const POST_CATALOG_PER_PORT = 4;
export const MAX_POST_CATALOG_PER_SITE = 24;
// 问题：原先用跨站全局硬上限 MAX_ACTIVE_TASKS = 64 限制活跃画师任务数，导致 P/BILIBILI/TWITTER 等慢站
// 占满 64 个画师坑位后直接拦截 claimNext，把端口完全空闲的 D/G/R34 等快站一并卡死；
// 各站已分别受 admitting(ports*QUEUED_PER_PORT) 与 postCatalog(MAX_POST_CATALOG_PER_SITE) 独立有界限流，
// 默认不再设跨站全局天花板（Infinity），彻底做到各排各队、互不阻塞。
export const MAX_ACTIVE_TASKS = Infinity;

export function pendingGroups(accounts, progress, exclude) {
  const pending = Array.from(accounts.keys()).filter(index => {
    const { platform, accountUid, status, first_full_done } = accounts[index];
    if (status === 'archived' || (progress.firstOnly && first_full_done)) return false;
    const key = progressFactKey(platform, accountUid);
    return !exclude?.has(key) && !progress.facts?.[key]?.exhausted;
  });
  return Map.groupBy(pending, index => accounts[index].platform);
}

// 统一的按站拆组与准入判定（自动扫与全量重扫共用同一权威实现）：
// 仅跳过无端口或当前繁忙的站点，其余空闲站点立即派发，避免单站阻塞拖住同画师其余站点。
export function partitionSiteGroups(accounts, progress, { portsFor, isBusy, parked, exclude }) {
  const groups = pendingGroups(accounts, progress, exclude);
  const deferred = new Map();
  const noPort = [];
  const busy = [];
  for (const [site, indices] of groups) {
    if (parked?.has(site) || !portsFor(site)) {
      deferred.set(site, indices);
      groups.delete(site);
      noPort.push(site);
    } else if (isBusy(site)) {
      deferred.set(site, indices);
      groups.delete(site);
      busy.push(site);
    }
  }
  return { groups, noPort, busy, deferred };
}

// A wake can arrive while all current requests are waiting on I/O. Keep the
// completion promise shared, but let the new work enter the scheduler immediately.
export function createTaskDrain({
  waitingForPort,
  pixivCapacity = () => LIMITS.PORT_CANDIDATES.length,
  siteCapacity = () => 1,
  clock = Date.now,
  runningTimeoutMs = DEFAULT_RUNNING_TIMEOUT_MS,
  retryBaseBackoffMs = DEFAULT_RETRY_BASE_MS,
  retryMaxBackoffMs = DEFAULT_RETRY_MAX_MS,
  maxAutoRetries = DEFAULT_MAX_AUTO_RETRIES,
  reapStaleRunning = () => ({ tasks: [], rescans: [] }),
  recoverGatePending = null,
  clearRecentlyPaired = null,
  postCatalogPerPort = POST_CATALOG_PER_PORT,
  maxPostCatalogCap = MAX_POST_CATALOG_PER_SITE,
  maxActiveTasks = MAX_ACTIVE_TASKS,
  repository, scheduler, accountsOf, executeTask, isImportPending, publishing, publishCrawl, publishPanel,
}) {
  const queuedPerPort = QUEUED_PER_PORT;
  // @state-holder crawl-task-drain — active incremental task leases, per-site block cache, backlog snapshot cache, and slot change listeners.
  const active = new Map();
  const blockedBy = new Map();
  const parked = new Map();
  const listeners = new Set();
  let claiming = false;
  let backlogSitesCache = null;
  let wake;
  let error;
  let drain;
  let requested = false;

  function invalidateBacklog() {
    backlogSitesCache = null;
  }

  function notifyChange() {
    invalidateBacklog();
    for (const listener of listeners) listener();
  }

  function incrementalActiveForSite(site) {
    let count = 0;
    for (const job of active.values()) {
      if (job.sites.has(site)) count += 1;
    }
    return count;
  }

  function computeBacklogSites() {
    const sites = new Set();
    for (const blocked of blockedBy.values()) {
      for (const site of blocked) sites.add(site);
    }
    if (typeof repository.claimPage === 'function') {
      const accountCache = new Map();
      for (let tier = 1; tier <= 3; tier++) {
        const page = repository.claimPage(tier, 0, 16);
        for (const row of page) {
          if (waitingForPort.has(row.id) || active.has(row.id)) continue;
          let accounts = accountCache.get(row.artist_id);
          if (!accounts) {
            accounts = accountsOf(row.artist_id);
            accountCache.set(row.artist_id, accounts);
          }
          const groups = pendingGroups(accounts, JSON.parse(row.progress_json ?? '{}'));
          for (const site of groups.keys()) sites.add(site);
        }
      }
    }
    return sites;
  }

  function hasIncrementalBacklog(site) {
    if (!claiming) return false;
    backlogSitesCache ??= computeBacklogSites();
    return backlogSitesCache.has(site);
  }

  function onReclaimed(reclaimed) {
    let removed = false;
    for (const task of reclaimed.tasks ?? []) {
      const job = active.get(task.id);
      if (job) {
        job.token.stale = true;
        job.token.abort.abort();
        active.delete(task.id);
        removed = true;
      }
    }
    if (removed) {
      blockedBy.clear();
      wake?.();
      notifyChange();
    }
  }

  function nextRunningDeadlineMs(now) {
    if (!active.size || !Number.isFinite(runningTimeoutMs) || runningTimeoutMs <= 0) return null;
    if (typeof repository.getTask !== 'function') return null;
    let soonest = runningTimeoutMs;
    for (const taskId of active.keys()) {
      const row = repository.getTask(taskId);
      if (!row || row.status !== 'running') continue;
      const remaining = (row.updated_at + runningTimeoutMs) - now;
      if (remaining < soonest) soonest = remaining;
    }
    return Math.max(1, soonest);
  }

  async function run() {
    const retried = new Set();
    clearRecentlyPaired?.();
    if (!isImportPending()) await publishing.promoteSettledArtists();
    // Recovery can outlive the last active catalog. Keep accepting wakes until
    // both queues are idle, including while a recovered cover is still pending.
    let recovering = !isImportPending() && Boolean(recoverGatePending);
    if (recovering) {
      Promise.resolve(recoverGatePending()).catch(err => { error = err; }).finally(() => {
        recovering = false;
        if (!active.size) wake?.(false);
      });
    }
    for (;;) {
      requested = false;
      reapStaleRunning();
      if (error && !active.size) throw error;
      const changed = Promise.withResolvers();
      let interrupted = false;
      wake = (workChanged = true) => {
        if (workChanged) claiming = true;
        interrupted ||= workChanged;
        changed.resolve();
      };
      let nextRetryWaitMs = null;
      if (!error && !isImportPending()) {
        claiming = true;
        const occupied = new Map();
        const admitting = new Map();
        const postCatalog = new Map();
        for (const job of active.values()) {
          for (const site of job.admitting) admitting.set(site, (admitting.get(site) ?? 0) + 1);
          for (const site of job.postCatalog) postCatalog.set(site, (postCatalog.get(site) ?? 0) + 1);
          // A released catalog can still have a pending priority decision
          // between records. Unrelated sites and same-tier work remain free.
          for (const site of [...job.sites, ...job.boundaries.values()]) {
            const tiers = occupied.get(site) ?? [];
            tiers.push(job.tier);
            occupied.set(site, tiers);
          }
        }
        let selected;
        const capacities = new Map([['P', pixivCapacity()]]);
        const byArtist = new Map();
        function portsFor(site) {
          if (!capacities.has(site)) capacities.set(site, siteCapacity(site));
          return capacities.get(site);
        }
        function maxPostCatalogFor(site) {
          const ports = portsFor(site);
          return Math.min(maxPostCatalogCap, Math.max(postCatalogPerPort, ports * postCatalogPerPort));
        }
        function busy(site, row, tier) {
          const tiers = occupied.get(site) ?? [];
          return (admitting.get(site) ?? 0) >= portsFor(site) * queuedPerPort ||
            (postCatalog.get(site) ?? 0) >= maxPostCatalogFor(site) ||
            (row.scope !== 'full_history' && tiers.some(current => current !== tier));
        }
        for (const job of active.values()) {
          job.resume?.(site => {
            if (!portsFor(site) || busy(site, job, job.tier)) return false;
            admitting.set(site, (admitting.get(site) ?? 0) + 1);
            occupied.set(site, [...(occupied.get(site) ?? []), job.tier]);
            job.sites.add(site);
            job.admitting.add(site);
            return true;
          });
        }
        function canStart(row, tier, exclude) {
          if (active.has(row.id) || waitingForPort.has(row.id)) return false;
          const isBusy = site => busy(site, row, tier);
          const previous = blockedBy.get(row.id);
          if (previous && previous.every(site => portsFor(site) && isBusy(site))) return false;
          if (blockedBy.delete(row.id)) invalidateBacklog();
          if (!byArtist.has(row.artist_id)) byArtist.set(row.artist_id, accountsOf(row.artist_id));
          const accounts = byArtist.get(row.artist_id);
          const { groups, noPort, busy: busySites, deferred } = partitionSiteGroups(
            accounts,
            JSON.parse(row.progress_json ?? '{}'),
            { portsFor, isBusy, parked: parked.get(row.id), exclude },
          );
          if (noPort.length && !groups.size && !busySites.length) {
            waitingForPort.add(row.id);
            invalidateBacklog();
            return false;
          }
          if (busySites.length && !groups.size) {
            blockedBy.set(row.id, [...deferred.keys()]);
            invalidateBacklog();
            return false;
          }
          if (exclude && !groups.size) return false;
          selected = { accounts, groups, deferred };
          return true;
        }
        let task;
        if (active.size < maxActiveTasks) {
          const cursor = {};
          for (;;) {
            task = scheduler.claimNext(canStart, cursor);
            if (task || !cursor.tier) break;
            await new Promise(setImmediate);
            if (interrupted || isImportPending()) break;
          }
        }
        if (!task && (interrupted || isImportPending())) continue;
        function launch(task, failedAt) {
          const { accounts, groups } = selected;
          const sites = new Set(groups.keys());
          const pending = new Set(sites);
          const postCatalog = new Set();
          const token = { stale: false, abort: new AbortController() };
          const job = {
            sites, admitting: pending, postCatalog, tier: task.tier, scope: task.scope, token,
            boundaries: new Map(),
            deferred: selected.deferred, parked, id: task.id, failedAt,
            siteSettled(site) {
              if (token.stale) return;
              if (postCatalog.delete(site)) {
                wake();
                notifyChange();
              }
            },
          };
          active.set(task.id, job);
          invalidateBacklog();
          executeTask(task, undefined, accounts, site => {
            if (token.stale) return;
            pending.delete(site);
            if (sites.delete(site)) postCatalog.add(site);
            wake();
            notifyChange();
          }, groups, job, site => {
            if (token.stale) return;
            if (pending.delete(site)) wake();
          }, () => token.stale, token.abort.signal).then(() => {
            if (token.stale) return;
            const detail = { kind: 'crawl-status', artistId: task.artist_id };
            publishCrawl?.(detail);
            publishPanel?.(detail);
          }).catch(err => {
            if (!token.stale) error = err;
          }).finally(() => {
            if (active.get(task.id)?.token !== token) return;
            active.delete(task.id);
            wake();
            notifyChange();
          });
        }
        if (task) {
          launch(task);
          await new Promise(setImmediate);
          continue;
        }
        // Read only a page of progress bodies per turn. Never hold a SQLite
        // iterator across I/O or write back a page read before a wake.
        const limit = 32;
        let after = 0;
        let requeued = 0;
        function retryPage() {
          const now = clock();
          const retryable = repository.listTasksByStatus(['failed_retryable'], { excludeRescans: true, after, limit });
          for (const row of retryable) {
            if (active.has(row.id)) continue;
            const decision = evaluateRetry(row, {
              now,
              retriedInDrain: retried.has(row.id),
              maxRetries: maxAutoRetries,
              baseMs: retryBaseBackoffMs,
              maxMs: retryMaxBackoffMs,
            });
            if (decision.eligible) {
              waitingForPort.delete(row.id);
              blockedBy.delete(row.id);
              retried.add(row.id);
              repository.updateTask(row.id, { status: 'queued', updatedAt: now });
              requeued += 1;
            } else if (row.progress_json && !waitingForPort.has(row.id)) {
              // A failed source keeps its retry deadline. An untouched source can
              // still take a free port without consuming that retry budget.
              const facts = JSON.parse(row.progress_json).facts ?? {};
              const attempted = new Set(Object.entries(facts)
                .filter(([, fact]) => fact.outcome !== 'no_eligible_port')
                .map(([key]) => key));
              if (active.size < maxActiveTasks && attempted.size && canStart(row, row.tier, attempted)) {
                launch(repository.updateTask(row.id, { status: 'running', updatedAt: now }), row.updated_at);
                requeued++;
                break;
              }
            }
            if (!decision.eligible && decision.waitMs != null) {
              nextRetryWaitMs = nextRetryWaitMs == null ? decision.waitMs : Math.min(nextRetryWaitMs, decision.waitMs);
            }
          }
          after = retryable.at(-1)?.id;
          return retryable.length === limit;
        }
        while (retryPage() && !requeued) {
          await new Promise(setImmediate);
          if (interrupted || isImportPending()) break;
        }
        if (requeued || interrupted || isImportPending()) {
          invalidateBacklog();
          if (requeued) await new Promise(setImmediate);
          continue;
        }
      }
      // A live drain can wait on recovery or I/O without claiming queued work.
      claiming = false;
      notifyChange();
      if (!active.size && !recovering) return;
      const runningWaitMs = nextRunningDeadlineMs(clock());
      const waitMs = runningWaitMs != null && nextRetryWaitMs != null
        ? Math.min(runningWaitMs, nextRetryWaitMs)
        : (runningWaitMs ?? nextRetryWaitMs);
      const timer = waitMs != null && Number.isFinite(waitMs)
        ? setTimeout(() => wake?.(), Math.max(1, waitMs))
        : null;
      timer?.unref?.();
      try {
        await changed.promise;
        if (!active.size && !recovering && !interrupted && !error) return;
      } finally {
        if (timer) clearTimeout(timer);
      }
    }
  }

  const runTasks = () => {
    requested = true;
    claiming = true;
    blockedBy.clear();
    waitingForPort.clear();
    parked.clear();
    invalidateBacklog();
    if (drain) wake?.();
    else drain = Promise.resolve().then(async () => {
      try {
        // An enrollment may arrive between run's final return and this
        // continuation. Its wake still belongs to the shared drain promise.
        do { await run(); } while (requested);
      } finally {
        error = undefined;
        claiming = false;
        drain = undefined;
        wake = undefined;
        blockedBy.clear();
        notifyChange();
      }
    });
    return drain;
  };

  runTasks.slots = {
    isDrainActive: () => Boolean(drain),
    hasPortWaiters: () => waitingForPort.size > 0 || parked.size > 0 ||
      blockedBy.size > 0 || active.values().some(job => job.deferred.size),
    incrementalActiveForSite,
    hasIncrementalBacklog,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
  runTasks.onReclaimed = onReclaimed;

  return runTasks;
}
