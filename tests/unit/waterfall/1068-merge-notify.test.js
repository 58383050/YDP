import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';

function sessionWith(round) {
  const notified = [];
  const session = createSimilaritySession({
    fetchRound: async () => round,
    fetchSince: async () => ({ rounds: [], nextCompletedSeq: round.completedSeq }),
    // 684 ①：无游标只建基线不消费；本例证通知合并，起点是已建立的水位 0。
    storage: { getItem: () => '0', setItem: () => {} },
    selectedArtists: () => [7],
    subscribeSelectionChanged: () => () => {},
    notify: (detail) => notified.push(detail),
  });
  session.subscribeApplied(() => true);
  session.start();
  return { session, notified };
}

// RUN-02：「若确实重排与检索完成合并为一条通知，否则仅完成通知」。
test('1068 真重排：重排事实与完成合并为同一条通知，不另发重排通知', async () => {
  const { session, notified } = sessionWith({ roundId: 3, status: 'completed', completedSeq: 9, reordered: true });
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 7, roundId: 3, reordered: true });
  assert.equal(notified.length, 1, '一条通知');
  assert.equal(notified[0].reordered, true);
  assert.equal(notified[0].completedSeq, 9, '同一条载荷携带完成事实');
  assert.equal(notified[0].roundId, 3);
});

test('1068 未重排：只有完成通知，载荷 reordered=false', async () => {
  const { session, notified } = sessionWith({ roundId: 4, status: 'completed', completedSeq: 10, reordered: false });
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 7, roundId: 4, reordered: false });
  assert.equal(notified.length, 1);
  assert.equal(notified[0].reordered, false);
});
