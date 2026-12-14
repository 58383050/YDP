// A wake can arrive while all current requests are waiting on I/O. Keep the
// completion promise shared, but let the new work enter the scheduler immediately.
export function createTaskDrain({
  waitingForPort,
  repository, scheduler, accountsOf, executeTask, isImportPending, publishing, publishCrawl, publishPanel,
}) {
  const active = new Map();
  let wake;
  let error;
  let drain;

  async function run() {
    const retried = new Set();
    publishing.promoteSettledArtists();
    for (;;) {
      if (error && !active.size) throw error;
      const changed = Promise.withResolvers();
      wake = changed.resolve;
      if (!error && !isImportPending()) {
        const inputs = new Map();
        const task = scheduler.claimNext((row, tier) => {
          if (active.has(row.id) || waitingForPort.has(row.id)) return false;
          const accounts = accountsOf(row.artist_id);
          inputs.set(row.id, accounts);
          return !accounts.length || accounts.some(({ platform }) =>
            ![...active.values()].some(job => job.sites.has(platform) && job.tier !== tier));
        });
        if (task) {
          const accounts = inputs.get(task.id);
          const sites = new Set(accounts.map(a => a.platform));
          active.set(task.id, { sites, tier: task.tier });
          executeTask(task, undefined, accounts, site => {
            sites.delete(site);
            wake();
          }).then(() => {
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
