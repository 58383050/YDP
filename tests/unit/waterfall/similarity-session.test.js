// B05 M5 单元：完成事实一次性消费（seq 688/689/1041/1068，GM-319/320 判据回原件）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';

const noopStorage = () => {
  // 684 ①：无游标 ⇒ 只建基线、不消费；本文件证一次性消费，起点是已建立的水位 0。
  const map = new Map([['similarity_cursor_7', '0']]);
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) };
};

test('688 同一轮只消费一次（SSE 与补取两路同过一登记）', async () => {
  const notified = [];
  let appliedCalls = 0;
  // r14-b04：reordered 取本轮事实（服务端 runner 唯一算出），不再由页面可见序比较得出。
  const rounds = new Map([[1, { roundId: 1, status: 'completed', completedSeq: 5, reordered: true }]]);
  let selectionChanged = null;
  const session = createSimilaritySession({
    fetchRound: async (artistId, roundId) => rounds.get(roundId),
    fetchSince: async () => ({ rounds: [], nextCompletedSeq: 5 }),
    storage: noopStorage(),
    selectedArtists: () => [7],
    subscribeSelectionChanged: (cb) => {
      selectionChanged = cb;
      return () => {};
    },
    notify: (detail) => notified.push(detail),
  });
  const off = session.subscribeApplied(() => {
    appliedCalls += 1;
    return true;
  });
  session.start();
  // SSE 事件到达
  await session.handleWaterfallEvent({ kind: 'similarity-started', artistId: 7, roundId: 1 });
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 7, roundId: 1 });
  assert.equal(notified.length, 1);
  assert.equal(notified[0].reordered, true);
  assert.equal(appliedCalls, 1);
  // 补取路径（勾选变化＝生产入口）再进入同一轮：不重复消费
  await selectionChanged();
  assert.equal(notified.length, 1);
  assert.equal(appliedCalls, 1);
  off();
});

test('689/1041 reordered 只影响通知文本语义（payload 载荷一致）', async () => {
  const notified = [];
  const session = createSimilaritySession({
    fetchRound: async () => ({ roundId: 2, status: 'completed', completedSeq: 6 }),
    fetchSince: async () => ({ rounds: [], nextCompletedSeq: 6 }),
    storage: noopStorage(),
    selectedArtists: () => [7],
    subscribeSelectionChanged: () => () => {},
    notify: (detail) => notified.push(detail),
  });
  session.subscribeApplied(() => true);
  session.start();
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 7, roundId: 2 });
  assert.equal(notified.length, 1);
  assert.equal(notified[0].reordered, false);
});

test('1068 无关画师完成不消费（范围判据）', async () => {
  const notified = [];
  const session = createSimilaritySession({
    fetchRound: async () => ({ roundId: 3, status: 'completed', completedSeq: 7 }),
    fetchSince: async () => ({ rounds: [], nextCompletedSeq: 7 }),
    storage: noopStorage(),
    selectedArtists: () => [7],
    subscribeSelectionChanged: () => () => {},
    notify: (detail) => notified.push(detail),
  });
  session.start();
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 9, roundId: 3 });
  assert.equal(notified.length, 0); // 9 不在 selected [7]
});

// r35t-b（m5-plan.md:689 / :692④）：核证通过且范围仍真 ⇒ 先 notify（离页也执行），
// 无挂载订阅者只暂停视图应用与定时器，完成事实仍交付一次、游标照常推进（N-01）。
test('688 零订阅者仍交付通知：视图留待重放，游标照常推进、不启动定时器', async () => {
  const storage = noopStorage();
  const notified = [];
  let appliedCalls = 0;
  // 完成序由服务端 MAX+1 分配、逐轮唯一：两轮共用同一 completedSeq 不是真实输入。
  // 第 5 轮在回挂之后才完成，故首次离页走查只可能读到第 4 轮。
  const rounds = new Map([
    [4, { roundId: 4, status: 'completed', completedSeq: 9 }],
  ]);
  const session = createSimilaritySession({
    fetchRound: async (artistId, roundId) => rounds.get(roundId),
    // 与 repository.listCompletedRoundsAfter 同契约（S-02）：游标只经批次走查推进。
    fetchSince: async (_artistId, after = null) => {
      const rows = after == null ? [] : [...rounds.values()].filter((row) => row.completedSeq > after);
      return { rounds: rows, nextCompletedSeq: rows.length ? rows.at(-1).completedSeq : (after ?? 0) };
    },
    storage,
    selectedArtists: () => [7],
    subscribeSelectionChanged: () => () => {},
    notify: (detail) => notified.push(detail),
  });
  session.start(); // 刻意不订阅 applied：复现「视图未挂载」的零订阅者状态

  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 7, roundId: 4 });
  assert.deepEqual(notified.map((detail) => detail.roundId), [4]); // 离页也执行通知
  assert.equal(storage.getItem('similarity_cursor_7'), '9'); // 离页交付的轮照常推进游标（N-01）
  assert.equal(appliedCalls, 0);

  // 事实不丢：订阅成立后，待重放队列里的那一轮被补应用后再发下一轮通知
  rounds.set(5, { roundId: 5, status: 'completed', completedSeq: 10 });
  session.subscribeApplied(() => {
    appliedCalls += 1;
    return true;
  });
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 7, roundId: 5 });
  assert.equal(appliedCalls, 2); // 第 4 轮由重放队列补应用，第 5 轮当次应用
  assert.deepEqual(notified.map((detail) => detail.roundId), [4, 5], '离页那轮不重复通知');
  assert.equal(storage.getItem('similarity_cursor_7'), '10');
});
