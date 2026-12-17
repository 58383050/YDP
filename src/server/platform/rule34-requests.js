import { createRequestClock } from './request-clock.js';
import { requestInterval } from './request-interval.js';

export function createRule34Requests() {
  const types = new Map();
  const pending = new Map();
  const clock = createRequestClock(requestInterval('R34'));

  function worker(route) {
    const lease = clock.worker(route);
    let activeTag;
    let waiting;
    async function lookup(tag) {
      while (pending.has(tag)) {
        const peers = pending.get(tag);
        const job = Promise.withResolvers();
        waiting = { peers, job };
        peers.add(job);
        await job.promise;
        if (!waiting) throw Object.assign(Error('gallery_incomplete'), { outcome: 'timeout' });
        waiting = undefined;
      }
      if (types.has(tag)) return types.get(tag);
      activeTag = tag;
      pending.set(tag, new Set());
      return null;
    }
    function finish(type) {
      if (type) {
        types.set(activeTag, type);
        if (types.size > 50000) types.delete(types.keys().next().value);
      }
      for (const job of pending.get(activeTag)) job.resolve();
      pending.delete(activeTag);
      activeTag = undefined;
    }
    function close() {
      if (waiting) {
        waiting.peers.delete(waiting.job);
        waiting.job.resolve();
        waiting = undefined;
      }
      if (activeTag !== undefined) finish();
      lease.close();
    }
    return { lookup, finish, prepare: lease.prepare, permit: lease.permit, close };
  }
  return { worker, cool: clock.cool };
}
