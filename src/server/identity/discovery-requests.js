import { createSiteQueue } from '../platform/site-queue.js';
import { creditIndex } from './coop-credits.js';
import { createSocietyServices } from './societies.js';

// One discovery run shares verified work evidence. Each artist waits only for
// its own failed sources. A source timer expires independently of the others.
export function createDiscoveryRequests(options) {
  const enqueue = createSiteQueue(1, options.identityRepo?.listSelection);
  const completed = new Map();
  const failures = new Map();
  const timers = new Map();
  const societies = createSocietyServices(options.identityRepo);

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

  return (batchCount, isCurrent, artistId) => {
    const authors = new Map();
    const pixivChecks = new Map();
    const retry = new Set();
    const request = (site, run) => enqueue(site, async () => {
      if (!isCurrent()) return { outcome: 'cancelled', candidates: [] };
      const result = await run();
      if (result.retry) retry.add(site);
      return result;
    }, artistId);
    // 同一画师的不同站点记录可指向同一账号或短链。只在本次 visit 内共享，
    // 后续重试重新经过队列和授权检查。P 队列串行，读写缓存均在出队时进行。
    function checkPixiv(key, run) {
      return request('P', async () => {
        if (pixivChecks.has(key)) return pixivChecks.get(key);
        const result = await run();
        pixivChecks.set(key, result);
        return result;
      });
    }
    function read(work) {
      const site = work.source;
      const key = site + ':' + work.id;
      return request(site, async () => {
        const cached = completed.get(key) ?? failures.get(site)?.get(key);
        if (cached) return cached;
        let result = await options.lookup(work, batchCount, isCurrent, authors);
        if (result.credits && isCurrent()) {
          const { tags, types } = result.credits;
          societies.onTags({ source: site, sourcePid: work.id, tags, tagTypes: types });
          const { first, circleOnly } = creditIndex(options.identityRepo)(result.credits, site);
          const candidates = result.candidates.filter(row => !circleOnly && row.displayName === first);
          const participants = result.candidates.filter(row => row.displayName !== first);
          result = { ...result, candidates, participants };
        }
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
      verifyPixivAccount: uid => checkPixiv('user:' + uid, () => options.verifyPixivAccount(uid, isCurrent)),
      readPixivLink: url => checkPixiv('link:' + url, () => options.readPixivLink(url)),
      findYande: (...args) => request('Y', () => options.findYande(...args)),
      findDanbooru: pid => request('D', () => options.findDanbooru(pid)),
      readYandeImage: url => request('Y', () => options.readYandeImage(url)),
      waitForRetry: attempt => Promise.race([...retry].map(site => resume(site, attempt))),
    };
  };
}
