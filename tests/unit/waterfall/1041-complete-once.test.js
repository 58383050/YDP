import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';

test('1041 合并唯一通知：同轮只消费一次', async () => {
  const notified = [];
  let appliedCalls = 0;
  let selectionChanged = null;
  // 684 的唯一闸门是持久游标：夹具必须是真持久存储，否则「已提交」无处可读。
  // 684 ①：无游标 ⇒ 只建基线、不消费；本例证「同轮只消费一次」，起点是已建立的水位 0。
  const store = new Map([['similarity_cursor_7', '0']]);
  const session = createSimilaritySession({
    fetchRound: async () => ({ roundId: 1, status: 'completed', completedSeq: 5, reordered: true }),
    fetchSince: async () => ({ rounds: [{ roundId: 1 }], nextCompletedSeq: 5 }),
    storage: { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, String(value)) },
    selectedArtists: () => [7],
    subscribeSelectionChanged: (cb) => {
      selectionChanged = cb;
      return () => {};
    },
    notify: (detail) => notified.push(detail),
  });
  session.subscribeApplied(() => { appliedCalls += 1; return true; });
  session.start();
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 7, roundId: 1, reordered: true });
  await selectionChanged(); // 补取入口再进入同一轮：同一轮仍只消费一次
  assert.equal(notified.length, 1);
  assert.equal(appliedCalls, 1);
});
