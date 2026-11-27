// B05 M5 整改 r14-b04（GM-319/320，二审 r7 阻断 1/3）：重排事实＝本轮整条画师瀑布流是否
// 真的重排，由服务端完成时唯一算出（runner.reorderedBy → similarity_round.reordered → 轮次读面）。
// 前端只透传：通知载荷 reordered 直接取本轮事实 fact.reordered；不接收任何可见序输入。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';

function sessionWith({ facts, apply = () => true }) {
  const notified = [];
  const viewArgs = [];
  let selectionChanged = null;
  const session = createSimilaritySession({
    fetchRound: async (artistId, roundId) => facts.get(roundId),
    fetchSince: async () => ({ rounds: [], nextCompletedSeq: 0 }),
    // 684 ①：无游标 ⇒ 只建基线、不消费；起点是已建立的水位 0。
    storage: { getItem: () => null, setItem: () => {} },
    selectedArtists: () => [7],
    subscribeSelectionChanged: (cb) => {
      selectionChanged = cb;
      return () => {};
    },
    notify: (detail) => notified.push(detail),
  });
  session.subscribeApplied((...args) => {
    viewArgs.push(args);
    return apply();
  });
  session.start();
  return { session, notified, viewArgs, selectionChanged: () => selectionChanged?.() };
}

const completed = (roundId, completedSeq, reordered) => ({ roundId, status: 'completed', completedSeq, reordered });

test('689 轮级 reordered=true → 通知一次、载荷 true', async () => {
  const facts = new Map([[1, completed(1, 5, true)]]);
  const { session, notified, viewArgs } = sessionWith({ facts });
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 7, roundId: 1 });

  assert.equal(notified.length, 1);
  assert.equal(notified[0].reordered, true);
  assert.equal(notified[0].roundId, 1);
  assert.equal(notified[0].completedSeq, 5);
  assert.equal(viewArgs.length, 1);
  assert.equal(viewArgs[0].length, 0, '重排旗标不下发视图');
});

test('689 轮级 reordered=false → false；会话无任何可见序入口（R7-02）', async () => {
  const facts = new Map([[1, completed(1, 5, false)]]);
  const { session, notified } = sessionWith({ facts });
  assert.equal(typeof session.provideSequence, 'undefined', '前端不得再持有可见序比较入口');
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 7, roundId: 1 });

  assert.equal(notified.length, 1);
  assert.equal(notified[0].reordered, false);
});

test('689 两轮并发：核证晚到也各取本轮事实，互不覆盖（R7-03 原始复现）', async () => {
  const facts = new Map([
    [1, completed(1, 5, true)],
    [2, completed(2, 6, false)],
  ]);
  const notified = [];
  let releaseRound1 = null;
  const session = createSimilaritySession({
    fetchRound: (artistId, roundId) => (roundId === 1
      ? new Promise((resolve) => {
        releaseRound1 = () => resolve(facts.get(1));
      })
      : Promise.resolve(facts.get(2))),
    fetchSince: async () => ({ rounds: [], nextCompletedSeq: 6 }),
    storage: { getItem: () => null, setItem: () => {} },
    selectedArtists: () => [7],
    subscribeSelectionChanged: () => () => {},
    notify: (detail) => notified.push(detail),
  });
  session.subscribeApplied(() => true);
  session.start();

  // 轮 1 完成先到，但其核证被挂起；轮 2 的开始与完成在这期间先进入队列。
  const first = session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 7, roundId: 1 });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(typeof releaseRound1, 'function', '轮 1 核证应已挂起');
  const startedSecond = session.handleWaterfallEvent({ kind: 'similarity-started', artistId: 7, roundId: 2 });
  const second = session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 7, roundId: 2 });
  releaseRound1();
  await Promise.all([first, startedSecond, second]);

  assert.deepEqual(notified.map((detail) => [detail.roundId, detail.reordered]), [[1, true], [2, false]]);
});

test('689 丢响应：第一次应用失败仍通知一次，重试成功不重复通知，值取本轮事实', async () => {
  const facts = new Map([[1, completed(1, 5, true)]]);
  let attempts = 0;
  const { session, notified, selectionChanged } = sessionWith({
    facts,
    apply: () => {
      attempts += 1;
      return attempts > 1;
    },
  });
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 7, roundId: 1 });

  assert.equal(attempts, 1);
  assert.equal(notified.length, 1, '视图未应用不阻断通知，该轮恰通知一次');

  await selectionChanged(); // 正常入口重试
  assert.equal(attempts, 2);
  assert.equal(notified.length, 1);
  assert.equal(notified[0].reordered, true);

  await selectionChanged(); // 再次进入同一轮不重复消费
  assert.equal(notified.length, 1);
});

test('689 轮事实缺 reordered（null）→ false，不猜', async () => {
  const facts = new Map([[1, completed(1, 5, null)]]);
  const { session, notified } = sessionWith({ facts });
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 7, roundId: 1 });

  assert.equal(notified.length, 1);
  assert.equal(notified[0].reordered, false);
});
