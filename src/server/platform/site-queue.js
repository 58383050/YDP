// One instance per task type. A rejected job releases only its own site's FIFO.
export function createSiteQueue(width = 1) {
  const queues = new Map();
  return async (site, run) => {
    const queue = queues.get(site) ?? { active: 0, waiting: [] };
    queues.set(site, queue);
    if (queue.active === width) await new Promise(resolve => queue.waiting.push(resolve));
    else queue.active++;
    try {
      return await Promise.resolve().then(run);
    } finally {
      if (queue.waiting.length) queue.waiting.shift()();
      else if (--queue.active === 0) queues.delete(site);
    }
  };
}
