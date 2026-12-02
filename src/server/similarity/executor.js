// B05 M5 逐对执行（GM-300/301/302/304/685/675）：复用已完成事实（GM-302/304）、同画师范围
//（GM-015）由调用方候选范围保证。确定性终点只有「封面不可得」一种，按 factsOf 的 coverState
// 落账后原样重抛；其余（含比对抛错）属在途错误，不落账、原样重抛。

export function createPairExecutor({ repository, metricsOfPair, comparePair, factsOf }) {
  const listeners = new Set();
  function emit(event) {
    for (const listener of listeners) listener(event);
  }
  return {
    async ensure(pair, { artistId, roundId = null, origin = 'new' } = {}) {
      const existing = repository.getCompletedPairFact(pair);
      if (existing) return existing;
      const facts = await factsOf(pair);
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
        throw err;
      }
      const metrics = await metricsOfPair(facts[0].cover, facts[1].cover);
      const result = comparePair(metrics);
      const fact = { artistId, roundId, ...pair, pairResult: result, pairState: 'completed', pairOrigin: origin };
      repository.savePairFact(fact);
      emit({ artistId, workId: pair.workId, pageKey: pair.pageKey, peerWorkId: pair.peerWorkId, peerPageKey: pair.peerPageKey });
      return fact;
    },
    subscribePairCompleted(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
