import { createRequire } from 'node:module';
const native = createRequire(import.meta.url)('../native/kernel.node');
import { displaySourceOf } from '../waterfall/display-source.js';
// B06 M3 封面按需调度器（seq 742/745/746/747/748/750）：
// 职责＝三组优先级队列（visible > imminent > rest）、在途共享、清理代次拦截、后台退避重试、写盘发布。
// 选源与保比例缩放取图转换归 cover/fetcher.js（F07 单一职责拆分）。
import { createCoverFetcher } from './fetcher.js';
import { createCoverReader, keyOf, normPageKey } from './cache-reader.js';
import { LIMITS } from '../platform/limits.js';

// Bound speculative preparation per site to one full 8-port, 3-slot wave.
// Actual network grants remain with the site/port pool.
const BACKGROUND_WINDOW = LIMITS.PORT_CANDIDATES.length * 3;

export function createCoverGenerator({
  listSelection = () => [],
  cache,
  factsOf,
  priority,
  clients,
  session,
  readBytes,
  pool = null,
  fetchRemote,
  runSite,
  scheduleTimer = (fn, ms) => {
    const t = setTimeout(fn, ms);
    t?.unref?.();
    return t;
  },
  clearScheduledTimer = (t) => clearTimeout(t),
  publish = () => {},
  onBackgroundExhausted = null,
  maxCoverPx,
  concurrency,
  retryDelayMs = 5000,
  isImportPending = () => false,
}) {
  const fetcher = createCoverFetcher({
    priority,
    clients,
    session,
    readBytes,
    pool,
    fetchRemote,
    runSite,
    maxCoverPx,
  });
  const inflight = new Map(); // key -> { promise, artistId, epoch }
  const artistEpoch = new Map(); // artistId -> number（清理画师时自增，拦截过时在途写盘与重试）
  const retryEntries = new Map(); // key -> { workId, pageKey, artistId, timer, ready }
  let visibleQueue = [];
  let imminentQueue = [];
  let restQueue = [];
  const unchecked = new Map();
  let continuation;
  const background = new Map();
  const bgWaiters = new Map();
  const failures = new Map();
  const readUsableCache = createCoverReader(cache);
  const foregroundBySite = new Map();
  // Classification belongs to this queue entry. Repeated pumps must not
  // query the entire waterfall again while a site's slots are occupied.
  function siteOf(item) {
    if (!Object.hasOwn(item, 'site')) {
      const facts = factsOf(item.workId, item.pageKey);
      item.artistId = facts?.artistId;
      item.site = facts && displaySourceOf(facts.versions, priority.pick);
    }
    return item.site;
  }
  function slots(site, low) {
    const width = concurrency ?? (low ? BACKGROUND_WINDOW : Infinity);
    return low && foregroundBySite.get(site) ? 0 : width - (background.get(site) ?? 0);
  }

  function epochOf(artistId) {
    return artistEpoch.get(artistId) ?? 0;
  }

  function clearRetry(key) {
    const entry = retryEntries.get(key);
    if (!entry) return;
    if (entry.timer != null) clearScheduledTimer(entry.timer);
    retryEntries.delete(key);
  }

  function armRetry(key, entry, delayMs) {
    entry.ready = false;
    entry.timer = scheduleTimer(() => {
      if (retryEntries.get(key) !== entry) return;
      entry.timer = null;
      entry.ready = true;
      pump();
    }, delayMs);
  }

  function scheduleRetry(workId, pageKey, artistId, expectedEpoch, variant, retryAfterMs = 0, retryPort = null) {
    if (epochOf(artistId) !== expectedEpoch) return;
    const key = keyOf(workId, pageKey, variant);
    if (retryEntries.has(key)) return;
    const entry = {
      workId, pageKey: normPageKey(pageKey), artistId, variant, timer: null, ready: false, port: retryPort,
    };
    retryEntries.set(key, entry);
    armRetry(key, entry, Math.max(retryDelayMs, retryAfterMs));
  }

  async function generateAndCache(workId, pageKey, poolTier, onWaiter, gatePort, variant, facts, startEpoch) {
    const pk = normPageKey(pageKey);
    const cached = await readUsableCache(workId, pk, variant);
    if (cached) {
      return { ok: true, bytes: cached.bytes, contentType: cached.contentType, revision: cached.revision };
    }

    if (!facts) return { ok: false, reason: 'cover_unavailable', retryable: true };
    if (epochOf(facts.artistId) !== startEpoch) return { ok: false, reason: 'cover_unavailable' };

    const produced = await fetcher.fetchCover(facts, poolTier, onWaiter, gatePort, variant);
    if (epochOf(facts.artistId) !== startEpoch) {
      return { ok: false, reason: 'cover_unavailable' };
    }
    const key = keyOf(workId, pk, variant);
    function failed(retryable) {
      const attempts = (failures.get(key)?.attempts ?? 0) + 1;
      const retry = Boolean(retryable);
      const exhausted = retry && attempts > 3;
      failures.set(key, { artistId: facts.artistId, attempts, retry, exhausted });
      if (retry && attempts <= 3) scheduleRetry(workId, pk, facts.artistId, startEpoch, variant, produced.retryAfterMs, produced.retryPort);
      else if (!retry && attempts > 1) publish({ workId, pageKey: pk, unavailable: true });
      else if (exhausted) onBackgroundExhausted?.({ workId, pageKey: pk, unavailable: true });
      return { ok: false, reason: 'cover_unavailable', retryable: retry, ...(exhausted ? { exhausted: true } : {}) };
    }
    if (!produced.ok) return failed(produced.retryable);
    readUsableCache.invalidate(key);
    let written;
    try {
      written = cache.write({
        workId: facts.workId,
        pageKey: pk,
        artistId: facts.artistId,
        variant,
        contentType: produced.contentType,
        bytes: produced.bytes,
      });
    } catch {
      return failed(true);
    }
    failures.delete(key);
    clearRetry(key);
    publish({ workId: facts.workId, pageKey: pk });
    return { ok: true, bytes: produced.bytes, contentType: produced.contentType, revision: written?.revision ?? null };
  }

  function setEntryTier(entry, nextTier) {
    if ((nextTier !== 'preview' && nextTier !== 'cover' && nextTier !== 'background') || entry.poolTier === nextTier) return;
    entry.poolTier = nextTier;
    entry.setTier?.(nextTier);
  }

  function runSingle(workId, pageKey, poolTier, variant, { foreground = false, gatePort = null, scheduled = false, prefetchedFacts } = {}) {
    const pk = normPageKey(pageKey);
    const key = keyOf(workId, pk, variant);
    const existing = inflight.get(key);
    const priorFailure = failures.get(key);
    if (priorFailure?.retry === false) return Promise.resolve({ ok: false, reason: 'cover_unavailable', retryable: false });
    if (!foreground && priorFailure?.exhausted) {
      return Promise.resolve({ ok: false, reason: 'cover_unavailable', retryable: true, exhausted: true });
    }
    if (existing) {
      if (poolTier === 'preview') setEntryTier(existing, 'preview');
      else if (poolTier === 'cover' && existing.poolTier === 'background') {
        existing.baseTier = 'cover';
        setEntryTier(existing, 'cover');
      }
      return existing.promise;
    }

    // 前台请求直接脱离队列占位并进入共享 promise（不清除已有退避定时器，F03）
    if (!scheduled) {
      visibleQueue = visibleQueue.filter((item) => keyOf(item.workId, item.pageKey, item.variant) !== key);
      imminentQueue = imminentQueue.filter((item) => keyOf(item.workId, item.pageKey, item.variant) !== key);
      restQueue = restQueue.filter((item) => keyOf(item.workId, item.pageKey, item.variant) !== key);
      unchecked.delete(key);
    }

    const facts = prefetchedFacts !== undefined ? prefetchedFacts : factsOf(workId, pk);
    const artistId = facts?.artistId ?? null;
    const epoch = artistId != null ? epochOf(artistId) : 0;

    const site = foreground && facts && displaySourceOf(facts.versions, priority.pick);
    if (foreground) foregroundBySite.set(site, (foregroundBySite.get(site) ?? 0) + 1);
    const entry = {
      promise: null, artistId, epoch, poolTier, baseTier: poolTier === 'cover' ? 'cover' : 'background', setTier: null, variant,
    };
    entry.promise = generateAndCache(workId, pk, poolTier, (fn) => {
      entry.setTier = fn;
      if (entry.poolTier !== poolTier) fn(entry.poolTier);
    }, gatePort, variant, facts, epoch).finally(() => {
      if (inflight.get(key) === entry) inflight.delete(key);
      if (foreground) foregroundBySite.set(site, foregroundBySite.get(site) - 1);
      if (foreground) pump();
    });
    inflight.set(key, entry);
    return entry.promise;
  }

  function* scheduledItems(selected) {
    for (const queue of [visibleQueue, imminentQueue, restQueue]) {
      const low = queue === restQueue;
      if (!queue.length) continue;
      const [ready, waiting] = native.schedule(queue, selected, siteOf, site => slots(site, low), item => {
        const key = keyOf(item.workId, item.pageKey, item.variant);
        return inflight.has(key) || retryEntries.has(key);
      });
      if (low) restQueue = waiting;
      else if (queue === visibleQueue) visibleQueue = waiting;
      else imminentQueue = waiting;
      for (const item of ready) yield { item, poolTier: low ? 'background' : 'preview' };
    }
    const retries = [...retryEntries].filter(([, entry]) => entry.ready);
    retries.sort(([, left], [, right]) => selected.has(right.artistId) - selected.has(left.artistId));
    for (const [key, entry] of retries) {
      if (slots(siteOf(entry), true) <= 0) continue;
      // F-04 r7：真正重发前核对同一口的最新冷却期限；被后到的 429 延长则继续等待。
      const remaining = pool != null && entry.port != null ? pool.cooldownRemaining(entry.port) : 0;
      if (remaining > 0) {
        armRetry(key, entry, remaining);
        continue;
      }
      retryEntries.delete(key);
      yield {
        item: entry,
        poolTier: 'background',
        gatePort: entry.port,
      };
    }
  }

  async function launchBg(workId, pageKey, variant, site, prefetchedFacts, poolTier = 'background') {
    background.set(site, (background.get(site) ?? 0) + 1);
    try {
      return await runSingle(workId, pageKey, poolTier, variant, { prefetchedFacts });
    } finally {
      background.set(site, background.get(site) - 1);
      pump();
    }
  }

  function waitingQueue(key) {
    for (const queue of bgWaiters.values()) {
      if (queue.has(key)) return queue;
    }
  }

  function pump() {
    if (isImportPending()) return;
    const scheduled = visibleQueue.length || imminentQueue.length || restQueue.length || retryEntries.size;
    for (const { item, poolTier, gatePort } of scheduled ? scheduledItems(new Set(listSelection())) : []) {
      const key = keyOf(item.workId, item.pageKey, item.variant);
      if (inflight.has(key) || retryEntries.has(key)) continue;
      const site = siteOf(item);
      background.set(site, (background.get(site) ?? 0) + 1);
      const request = runSingle(item.workId, item.pageKey, poolTier, item.variant, { gatePort, scheduled: true });
      const waiting = waitingQueue(key);
      if (waiting) {
        waiting.get(key).resolve(request);
        waiting.delete(key);
      }
      request.catch(() => {})
        .finally(() => {
          background.set(site, background.get(site) - 1);
          pump();
        });
    }
    for (const [site, queue] of bgWaiters) {
      for (const [key, waiter] of queue) {
        if (slots(site, true) <= 0) break;
        queue.delete(key);
        waiter.resolve(launchBg(waiter.workId, waiter.pageKey, waiter.variant, site, undefined, waiter.poolTier ?? 'background'));
      }
      if (!queue.size) bgWaiters.delete(site);
    }
  }

  async function getCover({ workId, pageKey = null, tier = 'preview', variant = 'sample', deferWhenBusy = false }) {
    const pk = normPageKey(pageKey);
    const key = keyOf(workId, pk, variant);
    const running = inflight.get(key);
    if (!running && !retryEntries.has(key) && (typeof cache.has !== 'function' || cache.has(workId, pk, variant))) {
      const cached = await readUsableCache(workId, pk, variant);
      if (cached) return { ok: true, bytes: cached.bytes, contentType: cached.contentType, revision: cached.revision };
    }
    if (!running && isImportPending()) {
      // PF-056：等待期先同步占位，避免缓存解码期间重复入队；命中后撤销占位。
      const key = keyOf(workId, pk, variant);
      if (!visibleQueue.some((item) => keyOf(item.workId, item.pageKey, item.variant) === key)) {
        visibleQueue.push({ workId, pageKey: pk, variant });
      }
      const cached = await readUsableCache(workId, pk, variant);
      if (cached) {
        visibleQueue = visibleQueue.filter((item) => keyOf(item.workId, item.pageKey, item.variant) !== key);
        return { ok: true, bytes: cached.bytes, contentType: cached.contentType, revision: cached.revision };
      }
      return { ok: false, reason: 'cover_unavailable' };
    }
    if (retryEntries.has(keyOf(workId, pk, variant))) return { ok: false, reason: 'cover_unavailable' };
    const waiting = waitingQueue(key);
    if (waiting) {
      const waiter = waiting.get(key);
      if (tier === 'preview') {
        waiting.delete(key);
        waiter.resolve(runSingle(workId, pk, 'preview', variant, { foreground: true }));
      } else if (tier === 'cover') {
        waiter.poolTier = 'cover';
      }
      return deferWhenBusy ? { ok: false, reason: 'cover_unavailable' } : waiter.promise;
    }
    if (tier !== 'preview' && !running) {
      const bgTier = tier === 'cover' ? 'cover' : 'background';
      const prefetchedFacts = factsOf(workId, pk);
      const site = prefetchedFacts && displaySourceOf(prefetchedFacts.versions, priority.pick);
      if (slots(site, true) > 0) return launchBg(workId, pk, variant, site, prefetchedFacts, bgTier);
      const { promise, resolve } = Promise.withResolvers();
      if (!bgWaiters.has(site)) bgWaiters.set(site, new Map());
      bgWaiters.get(site).set(key, { workId, pageKey: pk, variant, artistId: prefetchedFacts?.artistId, poolTier: bgTier, promise, resolve });
      // Crawl persists pendingWorks and resumes via publish, even if the
      // foreground promotes this waiter before a background slot opens.
      if (deferWhenBusy) {
        promise.catch(error => console.error('Queued cover failed', error));
        return { ok: false, reason: 'cover_unavailable' };
      }
      return promise;
    }
    return runSingle(workId, pk, tier, variant, { foreground: tier === 'preview' });
  }

  function admitRest() {
    continuation = null;
    native.admit(unchecked, cache, retryEntries, restQueue, 48);
    if (unchecked.size) continuation = setImmediate(() => {
      admitRest();
      pump();
    });
  }

  function schedule({ visible = [], imminent = [], rest = [], variant = 'sample' } = {}) {
    const seen = new Set();
    const normalizeList = (list, backgroundOnly = false) => {
      const out = [];
      for (const raw of list) {
        const workId = Number(raw?.workId);
        if (!Number.isInteger(workId) || workId <= 0) continue;
        const pageKey = normPageKey(raw?.pageKey);
        const key = keyOf(workId, pageKey, variant);
        if (seen.has(key) || retryEntries.has(key)) continue;
        seen.add(key);
        if (backgroundOnly) unchecked.set(key, { workId, pageKey, variant });
        else {
          unchecked.delete(key);
          if (!cache.has(workId, pageKey, variant)) out.push({ workId, pageKey, variant });
        }
      }
      return out;
    };
    const prevPending = rest.length > 0 ? [] : [...visibleQueue, ...imminentQueue, ...restQueue];
    visibleQueue = normalizeList(visible);
    imminentQueue = normalizeList(imminent);
    // 随最新视口双向刷新所有在途任务的端口池档位：仍在可见/即将可见区设为 preview，离开则降回 background
    const foregroundKeys = new Set(
      [...visibleQueue, ...imminentQueue].map((item) => keyOf(item.workId, item.pageKey, item.variant)),
    );
    for (const [key, entry] of inflight.entries()) {
      setEntryTier(entry, foregroundKeys.has(key) ? 'preview' : (entry.baseTier ?? 'background'));
    }
    if (rest.length > 0) {
      clearImmediate(continuation);
      unchecked.clear();
      restQueue = [];
      normalizeList(rest, true);
      admitRest();
    } else {
      const kept = [];
      for (const item of prevPending) {
        const k = keyOf(item.workId, item.pageKey, item.variant);
        if (seen.has(k) || cache.has(item.workId, item.pageKey, item.variant) || retryEntries.has(k)) continue;
        seen.add(k);
        kept.push(item);
      }
      restQueue = kept;
    }
    const scheduled = visibleQueue.length + imminentQueue.length + (rest.length > 0 ? restQueue.length + unchecked.size : 0);
    pump();
    return { scheduled };
  }

  function purgeArtist(artistId) {
    const nextEpoch = epochOf(artistId) + 1;
    artistEpoch.set(artistId, nextEpoch);
    for (const [key, entry] of [...inflight.entries()]) {
      if (entry.artistId === artistId && entry.epoch < nextEpoch) {
        inflight.delete(key);
      }
    }
    const belongsToArtist = (item) => factsOf(item.workId, item.pageKey)?.artistId === artistId;
    visibleQueue = visibleQueue.filter((item) => !belongsToArtist(item));
    imminentQueue = imminentQueue.filter((item) => !belongsToArtist(item));
    restQueue = restQueue.filter((item) => !belongsToArtist(item));
    for (const [key, item] of unchecked) if (belongsToArtist(item)) unchecked.delete(key);
    for (const [key, entry] of [...retryEntries.entries()]) {
      if (entry.artistId === artistId) clearRetry(key);
    }
    for (const queue of bgWaiters.values()) {
      for (const [key, entry] of queue) {
        if (entry.artistId !== artistId) continue;
        queue.delete(key);
        entry.resolve({ ok: false, reason: 'cover_unavailable' });
      }
    }
    cache.purgeArtist(artistId);
    readUsableCache.invalidateArtist(artistId);
    for (const [key, failure] of failures) if (failure.artistId === artistId) failures.delete(key);
  }

  function queueStats() {
    return {
      queued: visibleQueue.length + imminentQueue.length + restQueue.length + unchecked.size +
        [...bgWaiters.values()].reduce((sum, queue) => sum + queue.size, 0),
      running: inflight.size,
      retrying: retryEntries.size,
    };
  }

  return { getCover, schedule, purgeArtist, queueStats, busyCount: () => inflight.size, resume: pump };
}
