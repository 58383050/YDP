// B05 M5 逐对执行（GM-300/301/302/304/685/675）：复用已完成事实（GM-302/304）、同画师范围
//（GM-015）由调用方候选范围保证。确定性终点只有「封面不可得」一种，按 factsOf 的 coverState
// 落账后原样重抛；其余（含比对抛错）属在途错误，不落账、原样重抛。

import { setImmediate as yieldTurn } from 'node:timers/promises';

export function createPairExecutor({ repository, metricsOfPair, metricsOfBatch, comparePair, factsOf }) {
  const listeners = new Set();
  function emit({ artistId, workId, pageKey, peerWorkId, peerPageKey }) {
    const event = { artistId, workId, pageKey, peerWorkId, peerPageKey };
    for (const listener of listeners) listener(event);
  }

  async function covers(pair, { artistId, roundId = null, origin = 'new' }, pages) {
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
      repository.recordPairFailure({ artistId, roundId, ...pair, pairOrigin: origin, reason: 'cover_unavailable' });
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
      const fact = completedFact(pair, context, await metricsOfPair(...await covers(pair, context)));
      repository.savePairFact(fact);
      emit(fact);
      return fact;
    },
    async ensureBatch(pairs, context = {}) {
      const completed = [];
      const skipped = [];
      const pages = new Map();
      const pending = [];
      const inputs = [];
      const continueOnCoverFailure = context?.continueOnCoverFailure === true;
      const continueOnPeerUnavailable = context?.continueOnPeerUnavailable;
      try {
        for (const pair of repository.missingPairs(pairs)) {
          try {
            const input = await covers(pair, context, pages);
            if (metricsOfBatch) {
              pending.push(pair);
              inputs.push(input);
            } else {
              completed.push(completedFact(pair, context, await metricsOfPair(...input)));
            }
          } catch (error) {
            const peerUnavailable = continueOnPeerUnavailable != null
              && error?.code === 'cover_unavailable'
              && Array.isArray(error.workIds)
              && !error.workIds.includes(continueOnPeerUnavailable);
            if (!peerUnavailable && (!continueOnCoverFailure
              || !['cover_pending', 'cover_unavailable'].includes(error?.code))) throw error;
            skipped.push({ pair, error });
          }
        }
      } finally {
        try {
          if (pending.length) {
            const metrics = await metricsOfBatch(inputs);
            pending.forEach((pair, i) => completed.push(completedFact(pair, context, metrics[i])));
          }
        } finally {
          if (completed.length) {
            repository.savePairFacts(completed);
            for (const fact of completed) emit(fact);
          }
        }
      }
      // Cache hits can otherwise chain thousands of microtasks without polling I/O.
      // Never yield inside the commit or before its completion notifications.
      if (completed.length === 32) await yieldTurn();
      return { completed, skipped };
    },
    subscribePairCompleted(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
