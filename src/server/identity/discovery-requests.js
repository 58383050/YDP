import { createSiteQueue } from '../platform/site-queue.js';

// One discovery run shares verified work evidence. Each artist waits only for
// its own failed sources. A source timer expires independently of the others.
export function createDiscoveryRequests(options) {
  const enqueue = createSiteQueue();
  const completed = new Map();
  const failures = new Map();
  const timers = new Map();

  function resume(site, attempt) {
    if (!timers.has(site)) {
      const timer = options.waitForRetry(attempt, site).then(() => {
        failures.delete(site);
        timers.delete(site);
      });
      timers.set(site, timer);
    }
    return timers.get(site);
  }

  return (batchCount, isCurrent) => {
    const authors = new Map();
    const retry = new Set();
    const request = (site, run) => enqueue(site, async () => {
      if (!isCurrent()) return { outcome: 'cancelled', candidates: [] };
      const result = await run();
      if (result.retry) retry.add(site);
      return result;
    });
    function read(work) {
      const site = work.source;
      const key = site + ':' + work.id;
      return request(site, async () => {
        const cached = completed.get(key) ?? failures.get(site)?.get(key);
        if (cached) return cached;
        const result = await options.lookup(work, batchCount, isCurrent, authors);
        if (isCurrent()) {
          if (!result.retry) completed.set(key, result);
          else {
            if (!failures.has(site)) failures.set(site, new Map());
            failures.get(site).set(key, result);
          }
        }
        return result;
      });
    }
    return {
      read,
      readArtistLinks: record => request(record.platform, () => options.readArtistLinks(record)),
      folderPosts: (site, ...args) => request(site, () => options.folderPosts(site, ...args)),
      verifyPixivAccount: (...args) => request('P', () => options.verifyPixivAccount(...args)),
      readPixivLink: url => request('P', () => options.readPixivLink(url)),
      findYande: (...args) => request('Y', () => options.findYande(...args)),
      readYandeImage: url => request('Y', () => options.readYandeImage(url)),
      waitForRetry: attempt => Promise.race([...retry].map(site => resume(site, attempt))),
    };
  };
}
