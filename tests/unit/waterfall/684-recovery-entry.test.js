// B05 M5 二审 r10 反例 D（§2.6 第 684 行）：已有游标、断线期间完成一轮、重连后无任何新
// 完成事件 —— 重连（浏览器 open）与回页（页面挂载）都必须发起一次补取，该轮被交付
// （通知一次、游标推进）。两个入口都只走 session.flush，不设第二条推进路径。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';
import { createStreamHandlers } from '../../../src/web/shell/stream-wiring.js';

// 已有游标 0；服务端只有断线期间完成的第 1 轮，completedSeq=1。
function bench() {
  const store = new Map([['similarity_cursor_1', '0']]);
  const reads = [];
  const notified = [];
  const session = createSimilaritySession({
    fetchRound: async (artistId, roundId) => ({
      roundId, artistId, status: 'completed', completedSeq: 1, reordered: false,
    }),
    fetchSince: async (artistId, after) => {
      reads.push([artistId, after]);
      return { rounds: [{ roundId: 11, artistId, completedSeq: 1 }], nextCompletedSeq: 1 };
    },
    storage: {
      getItem: (key) => store.get(key) ?? null,
      setItem: (key, value) => store.set(key, value),
    },
    selectedArtists: () => [1],
    subscribeSelectionChanged: () => () => {},
    notify: (fact) => notified.push(fact),
  });
  session.subscribeApplied(() => true);
  session.start();
  const handlers = createStreamHandlers({
    session,
    refresh: () => {},
    bumpReviewRevision: () => {},
    bumpCrawlRevision: () => {},
    bumpNotificationsRevision() {},
    onDownload: () => {},
  });
  return { session, handlers, reads, notified, cursor: () => store.get('similarity_cursor_1') };
}

test('684 断线期间完成的轮：重连（open）补取并交付一次', async () => {
  const { handlers, reads, notified, cursor } = bench();
  await handlers.open();
  assert.deepEqual(reads, [[1, 0]], '重连按已有游标 0 发起一次补取');
  assert.deepEqual(notified.map((fact) => fact.roundId), [11], '该轮被交付、通知恰一次');
  assert.equal(cursor(), '1', '游标推进到该轮 completedSeq');
});

test('684 断线期间完成的轮：回页（挂载）补取并交付一次', async () => {
  const { session, reads, notified, cursor } = bench();
  await session.flush();
  assert.deepEqual(reads, [[1, 0]], '挂载按同一游标发起一次补取');
  assert.deepEqual(notified.map((fact) => fact.roundId), [11], '该轮被交付、通知恰一次');
  assert.equal(cursor(), '1', '游标推进到该轮 completedSeq');
});

test('684 WaterfallPage 挂载确实调用该入口（页面侧接线不靠文本空转）', () => {
  const source = fs.readFileSync(new URL('../../../src/web/waterfall/WaterfallPage.vue', import.meta.url), 'utf8');
  const mounted = source.slice(source.indexOf('mounted()'), source.indexOf('beforeDestroy()'));
  assert.match(mounted, /\$similarity\??\.flush\(/, 'mounted 内必须有 flush 调用');
});

test('684 两入口都汇入同一 flush：重复触发不重复交付同一轮', async () => {
  const { session, handlers, notified } = bench();
  await handlers.open();
  await session.flush();
  assert.deepEqual(notified.map((fact) => fact.roundId), [11], '同一轮只交付一次');
});

// 683 与 684 不是同一条义务：684 的挂载／重连补取只读「已完成未读」轮（fetchSince/fetchRound），
// 不得退化为「进页即发起检索」。本用例把两者的边界钉在请求面上。
test('684 挂载补取不越界到 683 的「进页发起检索」：只读完成事实，不启动检索', async () => {
  const calls = { round: 0, since: 0 };
  const session = createSimilaritySession({
    fetchRound: async (artistId, roundId) => {
      calls.round += 1;
      return { roundId, artistId, status: 'completed', completedSeq: 1, reordered: false };
    },
    fetchSince: async () => {
      calls.since += 1;
      return { rounds: [], nextCompletedSeq: 0 };
    },
    storage: { getItem: () => '0', setItem: () => {} },
    selectedArtists: () => [1],
    subscribeSelectionChanged: () => () => {},
  });
  session.subscribeApplied(() => true);
  session.start();
  await session.flush();
  // 无未读轮时只发生一次「读完成事实」的补取；不存在任何检索启动请求面。
  assert.deepEqual(calls, { round: 0, since: 1 }, '挂载只读完成事实一次，不启动检索');
});
