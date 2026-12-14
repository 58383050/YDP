// One instance per task type. A rejected job releases only its own site's FIFO.
export function createSiteQueue() {
  const tails = new Map();
  return (site, run) => {
    const job = (tails.get(site) ?? Promise.resolve()).then(run);
    const release = () => {
      if (tails.get(site) === tail) tails.delete(site);
    };
    const tail = job.then(release, release);
    tails.set(site, tail);
    return job;
  };
}
