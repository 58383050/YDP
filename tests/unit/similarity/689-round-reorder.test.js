import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';

test('689 reordered 只影响通知文本语义（payload 载荷一致）', async () => {
  const notified = [];
  const session = createSimilaritySession({
    fetchRound: async () => ({ roundId: 2, status: 'completed', completedSeq: 6, reordered: false }),
    fetchSince: async () => ({ rounds: [], nextCompletedSeq: 6 }),
    // 684 ①：无游标 ⇒ 只建基线、不消费；本用例证通知载荷，起点是已建立的水位 0。
    storage: { getItem: () => '0', setItem: () => {} },
    selectedArtists: () => [7],
    subscribeSelectionChanged: () => () => {},
    notify: (detail) => notified.push(detail),
  });
  session.subscribeApplied(() => true);
  session.start();
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 7, roundId: 2, reordered: false });
  assert.equal(notified.length, 1);
  assert.equal(Object.hasOwn(notified[0], 'completedSeq'), true);
  assert.equal(notified[0].roundId, 2);
});
