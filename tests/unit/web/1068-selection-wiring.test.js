// B05 M5 整改 r6（R2-B06 / 一审 r5 N-01）：会话范围与补取由真实勾选驱动，用行为断言而非源码文本。
// 分工：本文件钉会话函数语义（范围取自活勾选、零订阅不提交、补取每轮恰一次）；
// 「事件名 → 会话处理器」这一段见 tests/unit/web/1041-stream-wiring.test.js；
// 页面调用点见 tests/e2e/waterfall/688-completion-rescroll.spec.js（整轮完成一律回顶，reordered 两态）
// 与 tests/e2e/waterfall/1068-keep-position.spec.js（普通后台刷新保位）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';

function memoryStorage() {
  // 684 ①：无游标 ⇒ 只建基线、不消费；本文件证范围与补取，起点是已建立的水位 0。
  const values = new Map([
    ['similarity_cursor_1', '0'],
    ['similarity_cursor_2', '0'],
  ]);
  const writes = [];
  return {
    writes,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      writes.push([key, value]);
      values.set(key, value);
    },
  };
}

// 完成事实按轮号出料：completedSeq＝roundId，便于断言游标写的是哪一轮。
function roundFact(artistId, roundId) {
  return { artistId, roundId, status: 'completed', completedSeq: roundId, reordered: false };
}

test('1068 会话范围取自当前勾选：未接视图不提交，接上后补取范围是活取值 [1,2]', async () => {
  let ids = [1];
  const sinceArtists = [];
  const storage = memoryStorage();
  const notified = [];
  let applied = 0;
  // 完成事实按真实到达节奏补入：离页时只有第 10 轮已完成。
  const completed = new Map([[1, [[10, 10]]]]);
  const session = createSimilaritySession({
    fetchRound: async (artistId, roundId) => roundFact(artistId, roundId),
    // 与 repository.listCompletedRoundsAfter 同契约（S-02）：游标只经批次走查推进。
    fetchSince: async (artistId, after = null) => {
      sinceArtists.push(artistId);
      const rows = (after == null ? [] : (completed.get(artistId) ?? [])
        .filter(([, seq]) => seq > after)
        .map(([roundId, completedSeq]) => ({ roundId, completedSeq })));
      return { rounds: rows, nextCompletedSeq: rows.length ? rows.at(-1).completedSeq : (after ?? 0) };
    },
    storage,
    selectedArtists: () => ids,
    subscribeSelectionChanged: () => () => {},
    notify: (detail) => notified.push(detail),
  });
  session.start();
  // 范围内完成、但没有任何视图在消费：通知照发（:689 先 notify、离页也执行），
  // 游标照常推进（N-01）；视图未应用只体现在应用次数为 0、该轮留在待重放槽。
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 10 });
  assert.deepEqual(storage.writes, [['similarity_cursor_1', '10']], '离页交付的轮照常推进游标，视图槽留待回挂');
  assert.deepEqual(notified.map((detail) => detail.roundId), [10], '未接视图也交付该轮通知，且恰一次');
  assert.equal(applied, 0, '视图未应用：应用次数为 0');

  session.subscribeApplied(() => {
    applied += 1;
    return true;
  });
  ids = [1, 2]; // 真实勾选变化：范围是活取值，不是构造时的快照
  completed.set(1, [[10, 10], [11, 11]]);
  completed.set(2, [[21, 21]]);
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 11 });
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 2, roundId: 21 });

  assert.equal(applied, 3, '待重放槽在视图接上后被重放（10），再加 11、21 各一次');
  assert.deepEqual([...new Set(sinceArtists)].sort((a, b) => a - b), [1, 2], '补取范围＝当前勾选 [1,2]，不是构造时的 [1]');
  // 游标只增不减：先补提交留在待重放队列的 10，再提交 11；两画师的最终游标即各自最新轮。
  assert.deepEqual(
    [...new Map(storage.writes).entries()].map(([key, value]) => `${key}=${value}`).sort(),
    ['similarity_cursor_1=11', 'similarity_cursor_2=21'],
    '接上视图后两画师游标各停在最新完成轮',
  );
  assert.deepEqual(notified.map((detail) => detail.roundId).sort((a, b) => a - b), [10, 11, 21], '待重放的那轮在视图接上后被提交');
});

test('1068 勾选变化真的影响补取：范围外不取轮，范围内每轮恰一次', async () => {
  let ids = [1];
  const roundCalls = [];
  let onSelectionChanged = null;
  const storage = memoryStorage();
  const session = createSimilaritySession({
    fetchRound: async (artistId, roundId) => {
      roundCalls.push([artistId, roundId]);
      return roundFact(artistId, roundId);
    },
    fetchSince: async () => ({ rounds: [], nextCompletedSeq: null }),
    storage,
    selectedArtists: () => ids,
    subscribeSelectionChanged: (cb) => {
      onSelectionChanged = cb;
      return () => {};
    },
  });
  session.start();
  assert.equal(typeof onSelectionChanged, 'function', '会话经注入的通知口接收勾选变化');

  // 范围内完成但无视图：取轮一次，不提交（零订阅守卫）。
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 11 });
  assert.deepEqual(roundCalls, [[1, 11]]);
  assert.deepEqual(storage.writes, [], '补取无未读行时无游标可推进');

  // 范围外画师 9：完成事件不触发取轮。
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 9, roundId: 99 });
  assert.deepEqual(roundCalls, [[1, 11]], '范围外画师不触发取轮');

  // 真实勾选变化（面板重取完成 → 通知会话）：范围变为 [1,2]，画师 2 的待消费事实被补取。
  session.subscribeApplied(() => true);
  ids = [1, 2];
  await onSelectionChanged();
  assert.deepEqual(roundCalls, [[1, 11]], '勾选变化只重放待办，不重复取已取过的轮');

  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 2, roundId: 22 });
  assert.deepEqual(roundCalls, [[1, 11], [2, 22]], '加选后范围内事件触发取轮且每轮恰一次');

  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 9, roundId: 98 });
  assert.deepEqual(roundCalls, [[1, 11], [2, 22]], '范围外画师始终不取轮');
});
