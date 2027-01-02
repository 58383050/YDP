import { createSiteQueue } from '../platform/site-queue.js';
import { isLegacyProgress } from './source-progress.js';

// One progress writer per task. A capacity wake can add sites while earlier
// catalogs or covers are outstanding. Close admission before returning to settlement.
export async function runSiteGroups(groups, job, siteDone, {
  accounts, progress, state, facts, stale, readCatalog, processCatalog, onPortUnavailable,
}) {
  const fetchBySite = createSiteQueue();
  async function runSite(site, indices, releaseSite) {
    let stopped = false;
    let unavailable = false;
    let pendingCatalogs = indices.length;
    const markCatalogDone = () => { if (--pendingCatalogs === 0) releaseSite(); };
    const visits = await Promise.allSettled(indices.map(async a => {
      const factKey = facts.keyOf(accounts[a]);
      const prior = progress.facts?.[factKey];
      const legacy = isLegacyProgress(progress);
      if (!legacy && a < progress.account && !progress.facts) return markCatalogDone();
      const start = prior?.processed ?? (!legacy && a === progress.account ? progress.record : 0);
      let catalogDone = false;
      const finishCatalog = () => { if (!catalogDone) { catalogDone = true; markCatalogDone(); } };
      let readPromise;
      await fetchBySite(accounts[a].platform, () => {
        if (stopped) return;
        const fetched = Promise.withResolvers();
        const onCatalogFetched = () => { finishCatalog(); fetched.resolve(); };
        readPromise = readCatalog(a, factKey, onCatalogFetched).catch((error) => {
          stopped = true;
          fetched.resolve();
          if (error.outcome === 'no_eligible_port' && error.listReached === false) {
            unavailable = true;
            if (job && !stale()) {
              const sites = job.parked.get(job.id) ?? new Set();
              sites.add(site);
              job.parked.set(job.id, sites);
            }
            return undefined;
          }
          throw error;
        }).then((rows) => { fetched.resolve(); return rows; });
        return fetched.promise;
      });
      const records = readPromise ? await readPromise : undefined;
      finishCatalog();
      if (records) await processCatalog(a, factKey, records, start);
    }));
    if (unavailable) {
      if (job) job.deferred.set(site, indices.filter(a => !state.facts[facts.keyOf(accounts[a])]?.exhausted));
      else onPortUnavailable();
    }
    const failure = visits.find(result => result.status === 'rejected');
    if (failure) throw failure.reason;
  }

  const pending = [];
  function start(site, indices) {
    let released = false;
    function release() {
      if (released) return;
      released = true;
      siteDone?.(site);
    }
    pending.push(runSite(site, indices, release).finally(() => {
      release();
      job?.siteSettled?.(site);
    }).catch(reason => ({ site, reason })));
  }
  if (job) {
    job.resume = admit => {
      for (const [site, indices] of job.deferred) {
        if (job.parked.get(job.id)?.has(site) || !admit(site)) continue;
        job.deferred.delete(site);
        start(site, indices);
      }
    };
  }
  for (const [site, indices] of groups) start(site, indices);
  let failure;
  while (pending.length) {
    const results = await Promise.all(pending.splice(0));
    failure ??= results.find(Boolean);
  }
  if (job) job.resume = null;
  return failure;
}
