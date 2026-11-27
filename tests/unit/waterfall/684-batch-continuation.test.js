// B05 M5 二审 r10 反例 B（§2.6 第 684 行第 ③ 条）：整批成功且 nextCompletedSeq > 批前游标时，
// 同一趟 flush 内继续下一批，直到该画师无升序未读轮为止；任一轮未提交即停、游标停在最后成功的 seq。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';

// 取数面按 completedSeq 升序 LIMIT 返回未读行（与 repository.listCompletedRoundsAfter 同语义）。
function bench({ total, limit, statusOf = () => 'completed' }) {
  const rows = Array.from({ length: total }, (_, i) => ({ roundId: i + 1, artistId: 1, completedSeq: i + 1 }));
  const store = new Map([['similarity_cursor_1', '0']]);
  const reads = [];
  const delivered = [];
  const session = createSimilaritySession({
    fetchRound: async (artistId, roundId) => ({
      ...rows[roundId - 1], artistId, status: statusOf(roundId), reordered: false,
    }),
    fetchSince: async (artistId, after, batchLimit) => {
      reads.push([artistId, after, batchLimit]);
      const rounds = rows.filter((r) => r.completedSeq > (after ?? -Infinity)).slice(0, limit);
      return {
        rounds,
        nextCompletedSeq: rounds.length ? rounds[rounds.length - 1].completedSeq : (after ?? 0),
      };
    },
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    selectedArtists: () => [1],
    subscribeSelectionChanged: () => () => {},
    notify: (fact) => delivered.push(fact.roundId),
  });
  session.subscribeApplied(() => true);
  session.start();
  return { session, reads, delivered, cursor: () => store.get('similarity_cursor_1') };
}

test('684 整批成功后继续下一批：游标 0、25 轮、仅尾轮事件 ⇒ 1—25 全交付、游标 25、无未读', async () => {
  const { session, reads, delivered, cursor } = bench({ total: 25, limit: 20 });
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 25 });
  // m5-plan:692 ①：待办尾轮 25 先交付；批次从游标 0 起按升序补交 1—24。
  assert.deepEqual(delivered, [25, ...Array.from({ length: 24 }, (_, i) => i + 1)], '25 轮各交付一次');
  assert.equal(cursor(), '25', '游标推进到升序未读列表最后一个成功的 seq');
  assert.deepEqual(reads, [[1, 0, 20], [1, 20, 20]], '第二批从第一批末位游标续取，取不满即止');
});

test('684 续批仍逐轮按序提交：第二批中途一轮未完成即停，游标停在最后成功者', async () => {
  const { session, delivered, cursor } = bench({ total: 25, limit: 20, statusOf: (id) => (id === 23 ? 'running' : 'completed') });
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 25 });
  assert.deepEqual(delivered, [25, ...Array.from({ length: 22 }, (_, i) => i + 1)], '待办 25 先交付；批次 22 之后立即停止');
  assert.equal(cursor(), '22', '游标停在最后一个成功提交的 seq');
});

test('684 续批不越过更小未提交 seq：seq21 失败后 seq22—25 一律不处理', async () => {
  const { session, delivered, cursor } = bench({ total: 25, limit: 20, statusOf: (id) => (id === 21 ? 'running' : 'completed') });
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 25 });
  assert.deepEqual(delivered, [25, ...Array.from({ length: 20 }, (_, i) => i + 1)], '待办 25 先交付；第一批交付完即停');
  assert.equal(cursor(), '20', '游标停在 20，不按 max(旧,新) 越过 21');
});

test('684 批次取不满不续取：只剩 3 个未读轮时只读一次', async () => {
  const { session, reads, delivered } = bench({ total: 3, limit: 20 });
  await session.flush();
  assert.deepEqual(delivered, [1, 2, 3]);
  assert.deepEqual(reads, [[1, 0, 20]], '未取满一批即无下一批');
});

// 读面若重复返回同一轮（游标推进一次后不再前进），续批必须以「游标未推进」终止，不得原地空转。
test('684 续批以游标推进为终止条件：读面重复返回同一轮时不死循环', async () => {
  const store = new Map([['similarity_cursor_1', '0']]);
  let sinceCalls = 0;
  const delivered = [];
  const session = createSimilaritySession({
    fetchRound: async (artistId, roundId) => ({ roundId, artistId, status: 'completed', completedSeq: 1, reordered: false }),
    fetchSince: async () => {
      sinceCalls += 1;
      assert.ok(sinceCalls < 5, '不得对同一批反复取数');
      // 每次都给满 20 行、但都指向同一轮（游标无法推进）。
      return { rounds: Array.from({ length: 20 }, () => ({ roundId: 7, artistId: 1, completedSeq: 1 })), nextCompletedSeq: 1 };
    },
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    selectedArtists: () => [1],
    subscribeSelectionChanged: () => () => {},
    notify: (fact) => delivered.push(fact.roundId),
  });
  session.subscribeApplied(() => true);
  session.start();
  await session.flush();
  assert.deepEqual(delivered, [7], '同一轮只交付一次');
  assert.equal(sinceCalls, 2, '首批推进游标 0→1，第二批无新提交即停止续批');
});
