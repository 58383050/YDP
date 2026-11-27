// B05 M5 整改 r35t（m5-plan:689／:692③）：核证通过即交付完成通知（离页也执行），
// 视图应用只决定已挂载页是否刷新；游标由批次走查推进，与视图应用成败无关。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';

test('1041 视图应用返回 Promise<false>：完成事实仍交付一次，游标按批次走查推进', async () => {
  const writes = [];
  // 游标已持久为 4：本轮完成序 5 是该画师的下一个已交付水位（r18-f02：游标＝已交付水位）。
  const map = new Map([['similarity_cursor_7', '4']]);
  const notified = [];
  let applied = 0;
  let allow = false;
  let selectionChanged = null;
  const session = createSimilaritySession({
    fetchRound: async () => ({ roundId: 1, status: 'completed', completedSeq: 5, reordered: true }),
    // 与 repository.listCompletedRoundsAfter 同契约：无 after⇒基线段；有 after⇒升序未读行。
    // 游标只经批次走查推进（S-02），核证成功的那一轮必须出现在下一次补取里。
    fetchSince: async (_artistId, after = null) => {
      if (after == null) return { rounds: [], nextCompletedSeq: 5 };
      const rows = 5 > after ? [{ roundId: 1, completedSeq: 5 }] : [];
      return { rounds: rows, nextCompletedSeq: rows.length ? 5 : after };
    },
    storage: {
      getItem: (key) => map.get(key) ?? null,
      setItem: (key, value) => {
        writes.push([key, value]);
        map.set(key, value);
      },
    },
    selectedArtists: () => [7],
    subscribeSelectionChanged: (cb) => {
      selectionChanged = cb;
      return () => {};
    },
    notify: (detail) => notified.push(detail),
  });
  session.subscribeApplied(async () => {
    applied += 1;
    return allow; // 刷新真实失败，直到页面可应用
  });
  await session.start();
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 7, roundId: 1 });
  assert.ok(applied >= 1);
  assert.deepEqual(writes, [['similarity_cursor_7', '5']], '游标由批次走查推进到本轮完成序（:692③），与视图应用无关');
  assert.deepEqual(notified.map((detail) => detail.roundId), [1], '视图未应用仍交付完成通知恰一次（离页也执行）');
  allow = true;
  await selectionChanged(); // 正常入口重试
  assert.equal(notified.length, 1);
  assert.equal(map.get('similarity_cursor_7'), '5', '重试不重复推进游标，仍停在本轮完成序');
});

test('1041 视图应用抛错：完成事实仍交付一次', async () => {
  const notified = [];
  const session = createSimilaritySession({
    fetchRound: async () => ({ roundId: 2, status: 'completed', completedSeq: 6, reordered: false }),
    fetchSince: async () => ({ rounds: [], nextCompletedSeq: 6 }),
    storage: { getItem: () => null, setItem: () => {} },
    selectedArtists: () => [7],
    subscribeSelectionChanged: () => () => {},
    notify: (detail) => notified.push(detail),
  });
  session.subscribeApplied(() => {
    throw new Error('refresh_failed');
  });
  session.start();
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 7, roundId: 2 });
  assert.deepEqual(notified.map((detail) => detail.roundId), [2], '视图抛错仍交付完成通知恰一次');
});
