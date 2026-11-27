import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';

test('1068 无关画师完成不消费（范围判据）', async () => {
  const notified = [];
  let fetchCalls = 0;
  const session = createSimilaritySession({
    fetchRound: async () => {
      fetchCalls += 1;
      return { roundId: 3, status: 'completed', completedSeq: 7, reordered: true };
    },
    fetchSince: async () => ({ rounds: [], nextCompletedSeq: 7 }),
    storage: { getItem: () => null, setItem: () => {} },
    selectedArtists: () => [7],
    subscribeSelectionChanged: () => () => {},
    notify: (detail) => notified.push(detail),
  });
  session.start();
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 9, roundId: 3, reordered: true });
  assert.equal(notified.length, 0);
  assert.equal(fetchCalls, 0);
});
