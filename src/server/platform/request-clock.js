import { retryDelayFor429 } from './failure.js';
import { rankOf } from './port-arbitration.js';

function takeNext(queue) {
  let selected;
  let best = Infinity;
  for (const [key, job] of queue) {
    const rank = rankOf(job.route?.tier);
    if (rank < best) {
      selected = key;
      best = rank;
    }
  }
  const job = queue.get(selected);
  queue.delete(selected);
  return job;
}

export function createRequestClock(interval, slowRecovery = false, sharedCooldown = null) {
  const waiting = new Map();
  const preparing = new Map();
  let next = 0;
  let localCooldown = 0;
  let recoveringUntil = 0;
  let spacing = interval;
  let timer;

  const cooldownUntil = () => Math.max(localCooldown, sharedCooldown?.until ?? 0);

  function grant() {
    clearTimeout(timer);
    const now = Date.now();
    const activeCooldown = cooldownUntil();
    if (activeCooldown > now) {
      const retryAfter = String(Math.ceil((activeCooldown - now) / 1000));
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
      const job = takeNext(waiting);
      if (now >= recoveringUntil) spacing = interval;
      next = now + spacing;
      job.resolve();
    }
    if (preparing.size) {
      takeNext(preparing).resolve();
    }
    if (waiting.size || preparing.size) timer = setTimeout(grant, interval);
  }

  sharedCooldown?.listeners.add(grant);

  function worker(route) {
    const key = Symbol();
    function prepare() {
      if (!waiting.size && !preparing.size && cooldownUntil() <= Date.now()) return;
      if (route?.tier === 'detail' && cooldownUntil() <= Date.now()) return;
      const job = Promise.withResolvers();
      preparing.set(key, { ...job, route });
      grant();
      return job.promise;
    }
    function permit() {
      const job = Promise.withResolvers();
      waiting.set(key, { ...job, route });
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
    const activeCooldown = cooldownUntil();
    if (slowRecovery && now >= activeCooldown) {
      spacing = now < recoveringUntil ? Math.min(interval * 8, spacing * 2) : interval * 2;
    }
    localCooldown = Math.max(activeCooldown, now + retryDelayFor429(raw, now));
    if (slowRecovery) recoveringUntil = localCooldown + 120000;
    if (sharedCooldown) {
      sharedCooldown.until = Math.max(sharedCooldown.until, localCooldown);
      for (const notify of sharedCooldown.listeners) notify();
    } else {
      grant();
    }
  }
  return { worker, cool };
}
