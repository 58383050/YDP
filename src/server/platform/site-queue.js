import { takePreferred } from './artist-priority.js';

export function createSiteQueue(width = 1, listSelection) {
  const queues = new Map();
  return async (site, run, artistId) => {
    const queue = queues.get(site) ?? { active: 0, waiting: [] };
    queues.set(site, queue);
    if (queue.active === width) await new Promise(resolve => queue.waiting.push({ resolve, artistId }));
    else queue.active++;
    try {
      return await Promise.resolve().then(run);
    } finally {
      if (queue.waiting.length) {
        takePreferred(queue.waiting, job => job.artistId, listSelection?.()).resolve();
      } else if (--queue.active === 0) queues.delete(site);
    }
  };
}
