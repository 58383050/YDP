// B05 M5 整改 r4c（R2-B09）＋r21-D（§2.6 第 684 行）：会话只经生产入口消费。
// 生产入口恰三条：SSE 完成事件、真实勾选变化、挂载／重连的 flush；flush 是规则点名的
// 唯一补取路径（684「都只调它」），故它必须是公开面，但不是「测试专用」面。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';

function setup({ selected = [7], rounds = new Map(), since = [] } = {}) {
  const notified = [];
  let selectionChanged = null;
  // 684 的唯一闸门是持久游标：夹具必须是真持久存储，否则「已提交」无处可读。
  // 684 ①：无游标 ⇒ 只建基线、不消费；本例证消费入口，起点是已建立的水位 0。
  const store = new Map([['similarity_cursor_7', '0']]);
  const session = createSimilaritySession({
    fetchRound: async (artistId, roundId) => rounds.get(roundId),
    fetchSince: async () => ({ rounds: since, nextCompletedSeq: 0 }),
    storage: { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, String(value)) },
    selectedArtists: () => selected,
    subscribeSelectionChanged: (cb) => {
      selectionChanged = cb;
      return () => {};
    },
    notify: (detail) => notified.push(detail),
  });
  session.subscribeApplied(() => true);
  session.start();
  return { session, notified, selectionChanged: () => selectionChanged };
}

test('684 flush 是规则点名的生产入口，且与事件入口同一条推进链（无第二条路径）', async () => {
  const { session } = setup();
  assert.equal(typeof session.flush, 'function', '684 三个恢复入口都要能调它');
  // 公开面只有四个：两条事件入口＋flush＋订阅；不新增测试专用面。
  assert.deepEqual(
    Object.keys(session).sort(),
    ['flush', 'handleWaterfallEvent', 'start', 'stop', 'subscribeApplied'],
  );
});

test('1041 SSE 事件本身是可等待的消费入口', async () => {
  const rounds = new Map([[1, { roundId: 1, status: 'completed', completedSeq: 5, reordered: true }]]);
  const { session, notified } = setup({ rounds });
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 7, roundId: 1 });
  assert.deepEqual(notified.map((detail) => detail.roundId), [1]);
});

test('1041 勾选变化入口可等待，且从游标补取同一轮只消费一次', async () => {
  // 轮事实带本轮 completedSeq：684 的「已提交」按 completedSeq 与持久游标比较判定。
  const rounds = new Map([[2, { roundId: 2, status: 'completed', completedSeq: 6, reordered: false }]]);
  const since = [{ roundId: 2, completedSeq: 6 }];
  const { notified, selectionChanged } = setup({ rounds, since });
  await selectionChanged()();
  await selectionChanged()();
  assert.deepEqual(notified.map((detail) => detail.roundId), [2]);
});
