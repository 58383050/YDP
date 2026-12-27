// 429 上游节点冷却权威登记表（seq 239 / GM-196）：
// - 按作用域（默认 'P'）记录受限节点名与出口 IP 的冷却截止时刻（单调只延长、不缩短）；
// - 冷却期内节点与同出口 IP 节点均不可被选；
// - 冷却到期后自动从冷却表清除并恢复可选资格，且用单一 unref 定时器按需唤醒等待者（零轮询）。
import { retryDelayFor429 } from './failure.js';

const MAX_TIMEOUT_MS = 2_147_483_647;

export function createNodeCooldown({ now = () => Date.now() } = {}) {
  // @state-holder node-429-cooldown — per-scope cooling deadlines for rate-limited nodes and exit IPs.
  const scopes = new Map();
  const listeners = new Set();
  let timer = null;

  function bucket(scope, create = false) {
    const key = scope || 'P';
    let entry = scopes.get(key);
    if (!entry && create) {
      entry = { names: new Map(), ips: new Map() };
      scopes.set(key, entry);
    }
    return entry;
  }

  function clearTimer() {
    if (timer == null) return;
    clearTimeout(timer);
    timer = null;
  }

  function pruneMap(map, at, scope, kind, expired) {
    let earliest = Infinity;
    for (const [key, until] of map) {
      if (until <= at) {
        map.delete(key);
        if (expired) expired.push({ scope, kind, key });
      } else if (until < earliest) {
        earliest = until;
      }
    }
    return earliest;
  }

  function pruneAll(at, collect = false) {
    const expired = collect ? [] : null;
    let earliest = Infinity;
    for (const [scope, entry] of scopes) {
      earliest = Math.min(earliest, pruneMap(entry.names, at, scope, 'name', expired));
      earliest = Math.min(earliest, pruneMap(entry.ips, at, scope, 'ip', expired));
      if (entry.names.size === 0 && entry.ips.size === 0) scopes.delete(scope);
    }
    return { earliest, expired };
  }

  function armTimer() {
    clearTimer();
    if (listeners.size === 0 || scopes.size === 0) return;
    const at = now();
    const { earliest } = pruneAll(at, false);
    if (!Number.isFinite(earliest)) return;
    const delay = Math.min(Math.max(0, earliest - at), MAX_TIMEOUT_MS);
    timer = setTimeout(() => {
      timer = null;
      const fireAt = now();
      const { expired } = pruneAll(fireAt, true);
      armTimer();
      if (expired.length === 0 || listeners.size === 0) return;
      const expiredScopes = new Set(expired.map((item) => item.scope));
      const payload = { scopes: expiredScopes, entries: expired, at: fireAt };
      for (const listener of [...listeners]) {
        try {
          listener(payload);
        } catch (error) {
          console.error('node-cooldown expiry listener failed', error?.message ?? error);
        }
      }
    }, delay);
    timer.unref?.();
  }

  function resolveUntil(at, { retryAfter, retryAfterMs, cooldownUntil }) {
    if (Number.isFinite(cooldownUntil) && cooldownUntil > at) return cooldownUntil;
    if (Number.isFinite(retryAfterMs) && retryAfterMs > 0) return at + retryAfterMs;
    return at + retryDelayFor429(retryAfter, at);
  }

  function extend(map, key, until) {
    if (typeof key !== 'string' || key.length === 0) return 0;
    const current = map.get(key) ?? 0;
    const next = Math.max(current, until);
    map.set(key, next);
    return next;
  }

  function activeUntil(map, key, at) {
    if (!map || typeof key !== 'string' || key.length === 0) return 0;
    const until = map.get(key);
    if (until == null) return 0;
    if (until <= at) {
      map.delete(key);
      return 0;
    }
    return until;
  }

  function markCooling({
    scope = 'P',
    name = null,
    ip = null,
    retryAfter = null,
    retryAfterMs = 0,
    cooldownUntil = 0,
  } = {}) {
    const hasName = typeof name === 'string' && name.length > 0;
    const hasIp = typeof ip === 'string' && ip.length > 0;
    if (!hasName && !hasIp) return { until: 0, remainingMs: 0 };
    const at = now();
    const targetUntil = resolveUntil(at, { retryAfter, retryAfterMs, cooldownUntil });
    const entry = bucket(scope, true);
    const nameUntil = hasName ? extend(entry.names, name, targetUntil) : 0;
    const ipUntil = hasIp ? extend(entry.ips, ip, targetUntil) : 0;
    const until = Math.max(nameUntil, ipUntil);
    armTimer();
    return { until, remainingMs: Math.max(0, until - at) };
  }

  function remainingMs({ scope = 'P', name = null, ip = null, at = now() } = {}) {
    const entry = bucket(scope, false);
    if (!entry) return 0;
    const until = Math.max(
      activeUntil(entry.names, name, at),
      activeUntil(entry.ips, ip, at),
    );
    if (entry.names.size === 0 && entry.ips.size === 0) scopes.delete(scope || 'P');
    return until > at ? until - at : 0;
  }

  function isCooling(query = {}) {
    return remainingMs(query) > 0;
  }

  function nextExpiry({ scope = 'P', at = now() } = {}) {
    const entry = bucket(scope, false);
    if (!entry) return null;
    const earliest = Math.min(
      pruneMap(entry.names, at, scope || 'P', 'name', null),
      pruneMap(entry.ips, at, scope || 'P', 'ip', null),
    );
    if (entry.names.size === 0 && entry.ips.size === 0) scopes.delete(scope || 'P');
    return Number.isFinite(earliest) ? earliest : null;
  }

  function onExpire(listener) {
    listeners.add(listener);
    armTimer();
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) clearTimer();
    };
  }

  function dispose() {
    clearTimer();
    listeners.clear();
  }

  return { markCooling, isCooling, remainingMs, nextExpiry, onExpire, dispose };
}
