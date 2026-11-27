// B05 M5 r35（m5-plan:689／:692 ④）：重试槽每个画师一份。任一轮失败即停止本次串行推进并把
// 该轮放进槽；下一次 flush 只重放队首，失败又立即返回。离页期间可积压多槽，故槽内按 roundId
// 升序（N-02，见 1041-slot-order.test.js），回挂按轮序重放。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';

function bench({ cursor = '0', lookup } = {}) {
  const values = new Map([['similarity_cursor_1', cursor]]);
  const reads = [];
  const notices = [];
  let current = lookup;
  const session = createSimilaritySession({
    fetchRound: async (artistId, roundId) => {
      reads.push(roundId);
      return current(artistId, roundId);
    },
    fetchSince: async (artistId, after) => ({ rounds: [], nextCompletedSeq: after ?? 0 }),
    storage: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, String(value)),
    },
    selectedArtists: () => [1],
    subscribeSelectionChanged: () => {},
    notify: (fact) => notices.push(fact),
  });
  session.subscribeApplied(() => true);
  session.start();
  return {
    session,
    reads,
    notices,
    recover: () => {
      current = (artistId, roundId) => ({
        artistId, roundId, status: 'completed', completedSeq: roundId, reordered: false,
      });
    },
  };
}

test('684 重试槽只重放当前失败点：后到的更小 roundId 不插队，恢复后按失败点→待办推进', async () => {
  const benchCase = bench({ lookup: () => null });
  await benchCase.session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 2 });
  await benchCase.session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 1 });
  assert.deepEqual(benchCase.reads, [2, 2], '两次入口都只重放槽内第 2 轮');
  assert.deepEqual(benchCase.notices, []);

  benchCase.recover();
  await benchCase.session.flush();
  assert.deepEqual(benchCase.reads, [2, 2, 2, 1], '恢复后先交付第 2 轮，再交付待办第 1 轮');
  assert.deepEqual(benchCase.notices.map((fact) => fact.roundId), [2, 1]);
});
