// 第4阶段（用户 2026-12-19 裁决）：多画师同轮或连续完成时各自刷新、通知只交付一次，
// 范围外画师不消费，也不因画师之间并行而互相等待。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimilaritySession } from '../../../../src/web/waterfall/similarity-session.js';

function completed(artistId, roundId) {
  return { artistId, roundId, status: 'completed', completedSeq: roundId, reordered: false };
}

function fixture() {
  const values = new Map([
    ['similarity_cursor_1', '0'],
    ['similarity_cursor_2', '0'],
  ]);
  const roundReads = [];
  const notified = [];
  const applied = [];
  const session = createSimilaritySession({
    fetchRound: async (artistId, roundId) => {
      roundReads.push([artistId, roundId]);
      return completed(artistId, roundId);
    },
    fetchSince: async () => ({ rounds: [], nextCompletedSeq: 0 }),
    storage: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, String(value)),
    },
    selectedArtists: () => [1, 2],
    subscribeSelectionChanged: () => () => {},
    notify: (detail) => notified.push(detail),
  });
  session.subscribeApplied(() => {
    applied.push('view');
    return true;
  });
  return { session, roundReads, notified, applied };
}

test('第4阶段 多画师同轮完成：各通知一次，重复完成事件不再取轮/通知', async () => {
  const f = fixture();
  await Promise.all([
    f.session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 11 }),
    f.session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 2, roundId: 21 }),
  ]);
  assert.deepEqual(f.notified.map((item) => [item.artistId, item.roundId]).sort(), [[1, 11], [2, 21]]);
  assert.deepEqual(f.roundReads.sort(), [[1, 11], [2, 21]]);
  assert.equal(f.applied.length, 2, '两位画师各应用一次视图');

  await f.session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 11 });
  await f.session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 2, roundId: 21 });
  assert.equal(f.notified.length, 2, '重复完成事件不得二次通知');
  assert.equal(f.roundReads.length, 2, '重复完成事件不得二次核证');
  assert.equal(f.applied.length, 2, '重复完成事件不得二次应用视图');
});

test('第4阶段 多画师连续完成：范围外不消费，范围内后续轮次照常一次交付', async () => {
  const f = fixture();
  await f.session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 12 });
  await f.session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 9, roundId: 99 });
  await f.session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 2, roundId: 22 });

  assert.deepEqual(f.notified.map((item) => [item.artistId, item.roundId]), [[1, 12], [2, 22]]);
  assert.deepEqual(f.roundReads, [[1, 12], [2, 22]], '范围外画师 9 不得取轮');
  assert.equal(f.applied.length, 2);
});
