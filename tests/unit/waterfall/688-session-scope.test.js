// B05 M5 整改 r4c（R2-B06）：响应回来时必须遵守当前范围——跨画师切换后不得继续消费、
// 不得写游标、不得提交视图回调。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';

function storageProbe() {
  const writes = [];
  // 684 ①：无游标 ⇒ 只建基线、不消费；本文件证范围判据，起点是已建立的水位 0。
  const map = new Map([['similarity_cursor_7', '0']]);
  return {
    writes,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      writes.push([key, value]);
      map.set(key, value);
    },
  };
}

test('688 读请求在途时切换勾选：旧画师不再消费、不写游标、不回调视图', async () => {
  let selected = [7];
  const storage = storageProbe();
  const notified = [];
  const applied = [];
  const session = createSimilaritySession({
    fetchRound: async () => {
      selected = [8]; // 响应到达前用户切走了勾选
      return { roundId: 1, status: 'completed', completedSeq: 5, reordered: true };
    },
    fetchSince: async () => ({ rounds: [], nextCompletedSeq: 5 }),
    storage,
    selectedArtists: () => selected,
    subscribeSelectionChanged: () => () => {},
    notify: (detail) => notified.push(detail),
  });
  session.subscribeApplied((detail) => {
    applied.push(detail);
    return true;
  });
  session.start();
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 7, roundId: 1 });
  assert.deepEqual(notified, []);
  assert.deepEqual(applied, []);
  assert.deepEqual(storage.writes, []);
});

test('688 仍在范围内时照常消费（对照，证明上一条不是恒假）', async () => {
  const storage = storageProbe();
  const notified = [];
  const session = createSimilaritySession({
    fetchRound: async () => ({ roundId: 2, status: 'completed', completedSeq: 6, reordered: false }),
    // 与 repository.listCompletedRoundsAfter 同契约（S-02）：游标只经批次走查推进。
    fetchSince: async (_artistId, after = null) => {
      const rows = after != null && 6 > after ? [{ roundId: 2, completedSeq: 6 }] : [];
      return { rounds: rows, nextCompletedSeq: rows.length ? 6 : (after ?? 0) };
    },
    storage,
    selectedArtists: () => [7],
    subscribeSelectionChanged: () => () => {},
    notify: (detail) => notified.push(detail),
  });
  session.subscribeApplied(() => true);
  session.start();
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 7, roundId: 2 });
  assert.equal(notified.length, 1);
  assert.deepEqual(storage.writes.map(([key]) => key), ['similarity_cursor_7']);
});
