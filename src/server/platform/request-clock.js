import { retryDelayFor429 } from './failure.js';

export function createRequestClock(interval) {
  const waiting = new Map();
  const preparing = new Map();
  let next = 0;
  let cooldown = 0;
  let timer;

  function grant() {
    clearTimeout(timer);
    const now = Date.now();
    if (cooldown > now) {
      const retryAfter = String(Math.ceil((cooldown - now) / 1000));
      for (const job of [...waiting.values(), ...preparing.values()]) {
        job.reject(Object.assign(Error('gallery_incomplete'), { outcome: 'http_429', retryAfter }));
      }
      waiting.clear();
      preparing.clear();
      return;
    }
    if (waiting.size) {
      if (next > now) {
        timer = setTimeout(grant, next - now);
        return;
      }
      const [key, job] = waiting.entries().next().value;
      waiting.delete(key);
      next = now + interval;
      job.resolve();
    }
    if (preparing.size) {
      const [key, job] = preparing.entries().next().value;
      preparing.delete(key);
      job.resolve();
    }
    if (waiting.size || preparing.size) timer = setTimeout(grant, interval);
  }

  function worker() {
    const key = Symbol();
    function prepare() {
      if (!waiting.size && !preparing.size && cooldown <= Date.now()) return;
      const job = Promise.withResolvers();
      preparing.set(key, job);
      grant();
      return job.promise;
    }
    function permit() {
      const job = Promise.withResolvers();
      waiting.set(key, job);
      grant();
      return job.promise;
    }
    function close() {
      const job = waiting.get(key) ?? preparing.get(key);
      if (job) {
        waiting.delete(key);
        preparing.delete(key);
        job.reject(Object.assign(Error('gallery_incomplete'), { outcome: 'timeout' }));
        grant();
      }
    }
    return { prepare, permit, close };
  }

  function cool(raw) {
    const now = Date.now();
    cooldown = Math.max(cooldown, now + retryDelayFor429(raw, now));
    grant();
  }
  return { worker, cool };
}
