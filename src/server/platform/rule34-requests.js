import { retryDelayFor429 } from './failure.js';

export function createRule34Requests() {
  const types = new Map();
  const pending = new Map();
  const waiting = new Map();
  let next = 0;
  let cooldown = 0;
  let timer;

  function grant() {
    clearTimeout(timer);
    const now = Date.now();
    if (cooldown > now) {
      const retryAfter = String(Math.ceil((cooldown - now) / 1000));
      for (const job of waiting.values()) {
        job.reject(Object.assign(Error('gallery_incomplete'), { outcome: 'http_429', retryAfter }));
      }
      waiting.clear();
      return;
    }
    if (!waiting.size) return;
    if (next > now) {
      timer = setTimeout(grant, next - now);
      return;
    }
    const [key, job] = waiting.entries().next().value;
    waiting.delete(key);
    next = now + job.interval;
    job.resolve();
    if (waiting.size) timer = setTimeout(grant, job.interval);
  }

  function worker() {
    const key = Symbol();
    let activeTag;
    async function lookup(tag) {
      while (pending.has(tag)) await pending.get(tag).promise;
      if (types.has(tag)) return types.get(tag);
      activeTag = tag;
      pending.set(tag, Promise.withResolvers());
      return null;
    }
    function finish(type) {
      if (type) {
        types.set(activeTag, type);
        if (types.size > 50000) types.delete(types.keys().next().value);
      }
      pending.get(activeTag).resolve();
      pending.delete(activeTag);
      activeTag = undefined;
    }
    function permit(interval) {
      const job = Promise.withResolvers();
      waiting.set(key, { ...job, interval });
      grant();
      return job.promise;
    }
    function close() {
      if (activeTag !== undefined) finish();
      const job = waiting.get(key);
      if (job) {
        waiting.delete(key);
        job.reject(Object.assign(Error('gallery_incomplete'), { outcome: 'timeout' }));
        grant();
      }
    }
    return { lookup, finish, permit, close };
  }

  function cool(raw) {
    const now = Date.now();
    cooldown = Math.max(cooldown, now + retryDelayFor429(raw, now));
    grant();
  }
  return { worker, cool };
}
