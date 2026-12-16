import { LIMITS } from '../platform/limits.js';
import { progressFactKey } from './source-progress.js';

export function pendingGroups(accounts, progress) {
  const pending = Array.from(accounts.keys()).filter(index => {
    const { platform, accountUid } = accounts[index];
    return !progress.facts?.[progressFactKey(platform, accountUid)]?.exhausted;
  });
  return Map.groupBy(pending, index => accounts[index].platform);
}

// A wake can arrive while all current requests are waiting on I/O. Keep the
// completion promise shared, but let the new work enter the scheduler immediately.
export function createTaskDrain({
  waitingForPort,
  pixivCapacity = () => LIMITS.PORT_CANDIDATES.length,
  siteCapacity = () => 1,
  repository, scheduler, accountsOf, executeTask, isImportPending, publishing, publishCrawl, publishPanel,
}) {
  const active = new Map();
  const blockedBy = new Map();
  let wake;
  let error;
  let drain;

  async function run() {
    const retried = new Set();
    publishing.promoteSettledArtists();
    for (;;) {
      if (error && !active.size) throw error;
      const changed = Promise.withResolvers();
      let interrupted = false;
      wake = () => {
        interrupted = true;
        changed.resolve();
      };
      if (!error && !isImportPending()) {
        const occupied = new Map();
        const artists = new Set();
        for (const job of active.values()) {
          artists.add(job.artistId);
          for (const site of job.sites) {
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
        function canStart(row, tier) {
          if (artists.has(row.artist_id) || waitingForPort.has(row.id)) return false;
          function busy(site) {
            const tiers = occupied.get(site) ?? [];
            return tiers.length >= portsFor(site) * LIMITS.AJAX_CONCURRENCY_PER_PORT ||
              (row.scope !== 'full_history' && tiers.some(current => current !== tier));
          }
          const previous = blockedBy.get(row.id);
          if (previous && portsFor(previous) && busy(previous)) return false;
          blockedBy.delete(row.id);
          if (!byArtist.has(row.artist_id)) byArtist.set(row.artist_id, accountsOf(row.artist_id));
          const accounts = byArtist.get(row.artist_id);
          const groups = pendingGroups(accounts, JSON.parse(row.progress_json ?? '{}'));
          const deferred = [...groups.keys()].filter(site => !portsFor(site));
          for (const site of deferred) groups.delete(site);
          if (deferred.length && !groups.size) {
            waitingForPort.add(row.id);
            return false;
          }
          const blocker = [...groups.keys()].find(busy);
          if (blocker) {
            blockedBy.set(row.id, blocker);
            return false;
          }
          selected = { accounts, groups, deferred };
          return true;
        }
        const cursor = {};
        let task;
        for (;;) {
          task = scheduler.claimNext(canStart, cursor);
          if (task || !cursor.tier) break;
          await new Promise(setImmediate);
          if (interrupted || isImportPending()) break;
        }
        if (!task && (interrupted || isImportPending())) continue;
        if (task) {
          const { accounts, groups } = selected;
          const sites = new Set(groups.keys());
          active.set(task.id, { sites, tier: task.tier, artistId: task.artist_id });
          executeTask(task, undefined, accounts, site => {
            sites.delete(site);
            wake();
          }, groups, selected.deferred).then(() => {
            const detail = { kind: 'crawl-status', artistId: task.artist_id };
            publishCrawl?.(detail);
            publishPanel?.(detail);
          }).catch(err => { error = err; }).finally(() => {
            active.delete(task.id);
            wake();
          });
          await new Promise(setImmediate);
          continue;
        }
        const failed = repository.listTasksByStatus(['failed_retryable'])
          .filter(row => !retried.has(row.id) && !active.has(row.id));
        for (const row of failed) {
          retried.add(row.id);
          repository.updateTask(row.id, { status: 'queued' });
        }
        if (failed.length) continue;
      }
      if (!active.size) return;
      await changed.promise;
    }
  }

  return () => {
    blockedBy.clear();
    waitingForPort.clear();
    if (drain) wake?.();
    else drain = Promise.resolve().then(async () => {
      try {
        await run();
      } finally {
        error = undefined;
        drain = undefined;
      }
    });
    return drain;
  };
}
