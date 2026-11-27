// B05 M5 整改 r14-b04（GM-319/320，二审 r7 阻断 1）：视图回调只收「整轮完成」信号（零参数），
// reordered 只进通知载荷，且直接取本轮事实 fact.reordered（服务端 runner 完成时唯一算出）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';

async function runFor({ reordered, responseRoundId = 1 }) {
  const viewArgs = [];
  const notified = [];
  const session = createSimilaritySession({
    fetchRound: async () => ({ roundId: responseRoundId, status: 'completed', completedSeq: 5, reordered }),
    fetchSince: async () => ({ rounds: [], nextCompletedSeq: 5 }),
    // 684 ①：无游标 ⇒ 只建基线、不消费；本用例证通知载荷，起点是已建立的水位 0。
    storage: { getItem: () => '0', setItem: () => {} },
    selectedArtists: () => [7],
    subscribeSelectionChanged: () => () => {},
    notify: (detail) => notified.push(detail),
  });
  session.subscribeApplied((...args) => {
    viewArgs.push(args);
    return true;
  });
  session.start();
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 7, roundId: 1 });
  return { viewArgs, notified };
}

test('689 视图回调收到零个参数（重排旗标不下发视图）', async () => {
  const { viewArgs } = await runFor({ reordered: true });
  assert.equal(viewArgs.length, 1);
  assert.equal(viewArgs[0].length, 0);
});

test('689 通知载荷 reordered 取本轮事实：true/false/缺省→false', async () => {
  const cases = [
    { reordered: true, expected: true },
    { reordered: false, expected: false },
    { reordered: null, expected: false },
    { reordered: undefined, expected: false },
  ];
  for (const { reordered, expected } of cases) {
    const { notified } = await runFor({ reordered });
    assert.equal(notified.length, 1);
    assert.equal(notified[0].reordered, expected);
    assert.equal(notified[0].artistId, 7);
    assert.equal(notified[0].roundId, 1);
    assert.equal(notified[0].completedSeq, 5);
  }
});

test('689 核证响应 roundId 不一致：不发通知', async () => {
  const { notified } = await runFor({ reordered: true, responseRoundId: 2 });
  assert.equal(notified.length, 0);
});

test('689 首次重试等待 5000ms', async () => {
  const timers = [];
  const realSetTimeout = globalThis.setTimeout;
  const realClearTimeout = globalThis.clearTimeout;
  globalThis.setTimeout = (fn, ms) => {
    const timer = { fn, ms, unref() {} };
    timers.push(timer);
    return timer;
  };
  globalThis.clearTimeout = () => {};
  const session = createSimilaritySession({
    fetchRound: async () => null,
    fetchSince: async () => ({ rounds: [], nextCompletedSeq: 5 }),
    storage: { getItem: () => '0', setItem: () => {} },
    selectedArtists: () => [7],
    subscribeSelectionChanged: () => () => {},
    notify: () => {},
  });
  // 离页（零订阅者）不排定时器（S-03）；本用例证已挂载时首次重试的退避起点。
  session.subscribeApplied(() => true);
  try {
    await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 7, roundId: 1 });
    assert.equal(timers.length, 1);
    assert.equal(timers[0].ms, 5000);
  } finally {
    session.stop();
    globalThis.setTimeout = realSetTimeout;
    globalThis.clearTimeout = realClearTimeout;
  }
});
