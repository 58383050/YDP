// B05 M5 逐对执行（GM-300/301/302/304/685/675）：复用已完成事实（GM-302/304）、同画师范围
//（GM-015）由调用方候选范围保证。确定性终点只有「封面不可得」一种，按 factsOf 的 coverState
// 落账后原样重抛；其余（含比对抛错）属在途错误，不落账、原样重抛。

import { setImmediate as yieldTurn } from 'node:timers/promises';

// 问题：相似度配对直接同步写主库绕过 enqueueWrite 队列，与后台写/WAL 检查点抢锁时会同步阻塞事件循环（busy_timeout）；
// 且 ensureBatch 原先攒齐全部封面 Buffer 到 finally 才算指标抬高 arrayBuffers。统一走 enqueueWrite 并满 32 对即增量计算释放。
export function createPairExecutor({
  repository,
  metricsOfPair,
  metricsOfBatch,
  fingerprintOf = null,
  metricsOfFingerprintsBatch = null,
  comparePair,
  factsOf,
  onMatch = null,
  enqueueWrite = null,
}) {
  const persistWrite = (fn) => (enqueueWrite ? enqueueWrite(fn) : fn());
  const listeners = new Set();
  function emit({ artistId, workId, pageKey, peerWorkId, peerPageKey }) {
    const event = { artistId, workId, pageKey, peerWorkId, peerPageKey };
    for (const listener of listeners) listener(event);
  }

  async function covers(pair, { artistId, roundId = null, origin = 'new' }, pages, deferredFailures = null) {
    const facts = await factsOf(pair, pages);
    const pending = facts.some((fact) => fact.coverState === 'pending');
    if (pending) {
      const err = new Error('cover_pending');
      err.code = 'cover_pending';
      const workIds = [pair.workId, pair.peerWorkId];
      err.workIds = workIds.filter((_, index) => facts[index].coverState === 'pending');
      throw err;
    }
    const unavailable = facts.find((fact) => fact.coverState === 'unavailable');
    if (unavailable) {
      const failure = { artistId, roundId, ...pair, pairOrigin: origin, reason: 'cover_unavailable' };
      if (deferredFailures) {
        deferredFailures.push({ ...failure, pairResult: null, pairState: 'failed' });
      } else {
        await persistWrite(() => repository.recordPairFailure(failure));
      }
      const err = new Error('cover_unavailable');
      err.code = 'cover_unavailable';
      const workIds = [pair.workId, pair.peerWorkId];
      err.workIds = workIds.filter((_, index) => facts[index].coverState === 'unavailable');
      throw err;
    }
    return [facts[0].cover, facts[1].cover];
  }

  function completedFact(pair, { artistId, roundId = null, origin = 'new' }, metrics) {
    const result = comparePair(metrics);
    return { artistId, roundId, ...pair, pairResult: result, pairState: 'completed', pairOrigin: origin };
  }

  return {
    async ensure(pair, context = {}) {
      const existing = repository.getCompletedPairFact(pair);
      if (existing) return existing;
      const pairCovers = await covers(pair, context);
      const fact = completedFact(pair, context, await metricsOfPair(...pairCovers));
      await persistWrite(() => repository.savePairFact(fact));
      if (onMatch && fact.pairResult === 'match') {
        try { await onMatch(fact, pairCovers); } catch { /* 强同图复核异常不阻断粗筛落账 */ }
      }
      emit(fact);
      return fact;
    },
    async ensureBatch(pairs, context = {}) {
      const completed = [];
      const skipped = [];
      const pages = new Map();
      const loadedCovers = new Map();
      const pending = [];
      const inputs = [];
      const continueOnCoverFailure = context?.continueOnCoverFailure === true;
      const continueOnPeerUnavailable = context?.continueOnPeerUnavailable;
      const matchedCovers = [];
      // 问题：相似配对原先串行拉封面、每条失败单独写库吞吐低；改为 6 并发预取封面、32 对批量比对并合并落库
      const failedFacts = [];
      const COVER_FETCH_CONCURRENCY = 6;
      const PAIR_BATCH_LIMIT = 32;
      const FP_CACHE_LIMIT = 16384;
      const fingerprintCache = context?.fingerprintCache;
      const useFingerprintCache = Boolean(fingerprintCache && fingerprintOf && metricsOfFingerprintsBatch);
      const pageCacheKey = (workId, pageKey) => `${workId}#${pageKey ?? ''}`;
      const setFpCache = (key, entry) => {
        if (!fingerprintCache.has(key) && fingerprintCache.size >= FP_CACHE_LIMIT) {
          fingerprintCache.delete(fingerprintCache.keys().next().value);
        }
        fingerprintCache.set(key, entry);
      };
      const fpPending = [];
      const fpInputs = [];
      async function flushPendingBatch() {
        if (fpPending.length > 0) {
          const batchPairs = fpPending.splice(0, fpPending.length);
          const batchFps = fpInputs.splice(0, fpInputs.length);
          const metrics = metricsOfFingerprintsBatch(batchFps);
          for (let i = 0; i < batchPairs.length; i++) {
            const pair = batchPairs[i];
            const fact = completedFact(pair, context, metrics[i]);
            completed.push(fact);
            if (onMatch && fact.pairResult === 'match') matchedCovers.push([fact, null]);
          }
        }
        while (pending.length > 0) {
          const chunkPairs = pending.splice(0, PAIR_BATCH_LIMIT);
          const chunkInputs = inputs.splice(0, PAIR_BATCH_LIMIT);
          const metrics = await metricsOfBatch(chunkInputs);
          chunkPairs.forEach((pair, i) => {
            const fact = completedFact(pair, context, metrics[i]);
            completed.push(fact);
            if (onMatch && fact.pairResult === 'match') matchedCovers.push([fact, chunkInputs[i]]);
          });
        }
      }
      try {
        const missing = repository.missingPairs(pairs);
        if (useFingerprintCache) {
          // 问题：原先每批新建 pages Map 导致大画师旧封面被反复读盘与重算 SHA-256；命中单轮指纹缓存的页对直接走纯指纹比对。
          const uncached = [];
          for (const pair of missing) {
            const kA = pageCacheKey(pair.workId, pair.pageKey);
            const kB = pageCacheKey(pair.peerWorkId, pair.peerPageKey);
            const cA = fingerprintCache.get(kA);
            const cB = fingerprintCache.get(kB);
            if (cA?.state === 'ok' && cB?.state === 'ok') {
              fpPending.push(pair);
              fpInputs.push([cA.fp, cB.fp]);
              continue;
            }
            if (cA?.state === 'unavailable' || cB?.state === 'unavailable') {
              const unavailIds = [];
              if (cA?.state === 'unavailable') unavailIds.push(pair.workId);
              if (cB?.state === 'unavailable') unavailIds.push(pair.peerWorkId);
              const err = new Error('cover_unavailable');
              err.code = 'cover_unavailable';
              err.workIds = unavailIds;
              failedFacts.push({
                artistId: context.artistId, roundId: context.roundId ?? null, ...pair,
                pairOrigin: context.origin ?? 'new', reason: 'cover_unavailable', pairResult: null, pairState: 'failed',
              });
              const peerUnavailable = continueOnPeerUnavailable != null && !unavailIds.includes(continueOnPeerUnavailable);
              if (!peerUnavailable && !continueOnCoverFailure) throw err;
              skipped.push({ pair, error: err });
              continue;
            }
            uncached.push(pair);
          }
          const fpInflights = new Map();
          // 问题：pages 用 { cover: null } 占位后，若同批在途期间缓存被失效或 LRU 淘汰，二次查 fingerprintCache 会落空并把 null 传给 fingerprintOf 导致进程崩溃；
          // 本批内快照已命中的指纹并改用 .catch 兜底，既避免传 null 也防止预取期未捕获拒绝。
          const batchFpSnapshot = new Map();
          const fpForCover = (key, cover) => {
            let p = fpInflights.get(key);
            if (!p) {
              p = Promise.resolve(fingerprintOf(cover)).then((fp) => {
                setFpCache(key, { state: 'ok', fp });
                return fp;
              });
              fpInflights.set(key, p);
            }
            return p;
          };
          const prefetched = new Array(uncached.length);
          let nextLaunch = 0;
          let consumed = 0;
          const launchMore = () => {
            while (nextLaunch < uncached.length && nextLaunch - consumed < COVER_FETCH_CONCURRENCY) {
              const idx = nextLaunch++;
              const pair = uncached[idx];
              const kA = pageCacheKey(pair.workId, pair.pageKey);
              const kB = pageCacheKey(pair.peerWorkId, pair.peerPageKey);
              // 已在 fingerprintCache 命中的一侧预先占位并快照指纹，避免 factsOf 重复读盘或中途失效传 null。
              const cachedA = fingerprintCache.get(kA);
              if (cachedA?.state === 'ok' && !pages.has(kA)) {
                batchFpSnapshot.set(kA, cachedA.fp);
                pages.set(kA, Promise.resolve({ coverState: 'available', cover: null }));
              }
              const cachedB = fingerprintCache.get(kB);
              if (cachedB?.state === 'ok' && !pages.has(kB)) {
                batchFpSnapshot.set(kB, cachedB.fp);
                pages.set(kB, Promise.resolve({ coverState: 'available', cover: null }));
              }
              prefetched[idx] = covers(pair, context, pages, failedFacts).then(
                async ([covA, covB]) => {
                  if (covA != null) loadedCovers.set(kA, covA);
                  if (covB != null) loadedCovers.set(kB, covB);
                  const snapA = batchFpSnapshot.get(kA) ?? (fingerprintCache.get(kA)?.state === 'ok' ? fingerprintCache.get(kA).fp : null);
                  const snapB = batchFpSnapshot.get(kB) ?? (fingerprintCache.get(kB)?.state === 'ok' ? fingerprintCache.get(kB).fp : null);
                  const [fpA, fpB] = await Promise.all([
                    snapA ?? fpForCover(kA, covA),
                    snapB ?? fpForCover(kB, covB),
                  ]);
                  return { ok: true, value: [fpA, fpB] };
                },
              ).catch(
                (error) => {
                  if (error?.code === 'cover_unavailable' && Array.isArray(error.workIds)) {
                    if (error.workIds.includes(pair.workId)) setFpCache(kA, { state: 'unavailable' });
                    if (error.workIds.includes(pair.peerWorkId)) setFpCache(kB, { state: 'unavailable' });
                  }
                  return { ok: false, error };
                },
              );
            }
          };
          launchMore();
          for (let i = 0; i < uncached.length; i++) {
            const pair = uncached[i];
            const settled = await prefetched[i];
            consumed = i + 1;
            if (settled.ok) {
              launchMore();
              fpPending.push(pair);
              fpInputs.push(settled.value);
            } else {
              const error = settled.error;
              const peerUnavailable = continueOnPeerUnavailable != null
                && error?.code === 'cover_unavailable'
                && Array.isArray(error.workIds)
                && !error.workIds.includes(continueOnPeerUnavailable);
              if (!peerUnavailable && (!continueOnCoverFailure
                || !['cover_pending', 'cover_unavailable'].includes(error?.code))) throw error;
              launchMore();
              skipped.push({ pair, error });
            }
          }
        } else {
          const prefetched = new Array(missing.length);
          let nextLaunch = 0;
          let consumed = 0;
          const launchMore = () => {
            while (nextLaunch < missing.length && nextLaunch - consumed < COVER_FETCH_CONCURRENCY) {
              const idx = nextLaunch++;
              prefetched[idx] = covers(missing[idx], context, pages, failedFacts).then(
                value => ({ ok: true, value }),
                error => ({ ok: false, error }),
              );
            }
          };
          launchMore();
          for (let i = 0; i < missing.length; i++) {
            const pair = missing[i];
            const settled = await prefetched[i];
            consumed = i + 1;
            if (settled.ok) {
              launchMore();
              const input = settled.value;
              if (metricsOfBatch) {
                pending.push(pair);
                inputs.push(input);
                if (pending.length >= PAIR_BATCH_LIMIT) await flushPendingBatch();
              } else {
                const fact = completedFact(pair, context, await metricsOfPair(...input));
                completed.push(fact);
                if (onMatch && fact.pairResult === 'match') matchedCovers.push([fact, input]);
              }
            } else {
              const error = settled.error;
              const peerUnavailable = continueOnPeerUnavailable != null
                && error?.code === 'cover_unavailable'
                && Array.isArray(error.workIds)
                && !error.workIds.includes(continueOnPeerUnavailable);
              if (!peerUnavailable && (!continueOnCoverFailure
                || !['cover_pending', 'cover_unavailable'].includes(error?.code))) throw error;
              launchMore();
              skipped.push({ pair, error });
            }
          }
        }
      } finally {
        try {
          await flushPendingBatch();
        } finally {
          const toSave = failedFacts.length ? [...failedFacts, ...completed] : completed;
          if (toSave.length) {
            await persistWrite(() => repository.savePairFacts(toSave));
          }
          if (completed.length) {
            for (const [fact, pairCovers] of matchedCovers) {
              try {
                let resolvedCovers = pairCovers;
                if (!resolvedCovers) {
                  const kA = pageCacheKey(fact.workId, fact.pageKey);
                  const kB = pageCacheKey(fact.peerWorkId, fact.peerPageKey);
                  const covA = loadedCovers.get(kA) ?? null;
                  const covB = loadedCovers.get(kB) ?? null;
                  if (covA != null && covB != null) {
                    resolvedCovers = [covA, covB];
                  } else {
                    const matchPages = new Map();
                    if (covA != null) matchPages.set(kA, Promise.resolve({ coverState: 'available', cover: covA }));
                    if (covB != null) matchPages.set(kB, Promise.resolve({ coverState: 'available', cover: covB }));
                    resolvedCovers = await covers(fact, context, matchPages);
                    if (resolvedCovers[0] != null) loadedCovers.set(kA, resolvedCovers[0]);
                    if (resolvedCovers[1] != null) loadedCovers.set(kB, resolvedCovers[1]);
                  }
                }
                await onMatch(fact, resolvedCovers);
              } catch { /* 强同图复核异常不阻断粗筛落账 */ }
            }
            for (const fact of completed) emit(fact);
          }
        }
      }
      // Cache hits can otherwise chain thousands of microtasks without polling I/O.
      // Never yield inside the commit or before its completion notifications.
      if (completed.length >= PAIR_BATCH_LIMIT) await yieldTurn();
      return { completed, skipped };
    },
    subscribePairCompleted(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
