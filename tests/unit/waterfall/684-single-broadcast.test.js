// B05 M5 二审 r11 反例 C（§2.6 第 684 行「消费以 roundId 为唯一键，不以游标为过滤器」）：
// 一次广播、两个会话共享同一持久游标。第二个会话不得因第一个会话先写游标而丢轮；
// 每个会话内该 roundId 仍只消费一次。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';

// 两个浏览会话共用一个持久游标（同一 localStorage），服务端只完成一轮、只广播一次。
function bench() {
  const store = new Map([['similarity_cursor_1', '0']]);
  const rounds = [];
  const stats = { A: { notice: [], views: 0 }, B: { notice: [], views: 0 } };

  const fetchSince = async (artistId, after, limit) => {
    const rows = rounds.filter((r) => r.completedSeq > (after ?? -Infinity)).slice(0, limit);
    return { rounds: rows, nextCompletedSeq: rows.at(-1)?.completedSeq ?? after ?? 0 };
  };
  const fetchRound = async (artistId, roundId) => rounds.find((r) => r.roundId === roundId) ?? null;

  const open = (name) => {
    const session = createSimilaritySession({
      fetchRound,
      fetchSince,
      storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) },
      selectedArtists: () => [1],
      subscribeSelectionChanged: () => () => {},
      notify: (fact) => stats[name].notice.push(fact.roundId),
    });
    session.subscribeApplied(() => (stats[name].views += 1, true));
    session.start();
    return session;
  };

  return { store, rounds, stats, open };
}

test('684 一次广播两会话共享游标：各会话各交付一次', async () => {
  const { store, rounds, stats, open } = bench();
  // 两会话都在游标 0 上跑过一轮补取（第二会话已缓存/读过共享游标）。
  const a = open('A');
  const b = open('B');
  await a.flush({ artistId: 1 });
  await b.flush({ artistId: 1 });

  // 服务端完成第 1 轮，只广播一次：两会话各收到同一帧。
  rounds.push({ roundId: 10, completedSeq: 1, status: 'completed', reordered: false });
  await a.flush({ artistId: 1, roundId: 10 });
  await b.flush({ artistId: 1, roundId: 10 });

  assert.deepEqual(stats.A.notice, [10], '第一会话交付该轮一次');
  assert.equal(stats.A.views, 1);
  assert.deepEqual(stats.B.notice, [10], '第二会话不得因共享游标先写而丢轮');
  assert.equal(stats.B.views, 1, '第二会话应用该轮一次');
  assert.equal(store.get('similarity_cursor_1'), '1');
});

test('684 同一会话收到同一帧两次：按 roundId 只交付一次', async () => {
  const { store, rounds, stats, open } = bench();
  const a = open('A');
  await a.flush({ artistId: 1 });
  rounds.push({ roundId: 10, completedSeq: 1, status: 'completed', reordered: false });
  await a.flush({ artistId: 1, roundId: 10 });
  await a.flush({ artistId: 1, roundId: 10 });

  assert.deepEqual(stats.A.notice, [10]);
  assert.equal(stats.A.views, 1);
  assert.equal(store.get('similarity_cursor_1'), '1');
});

test('684 游标未覆盖的轮仍按事件身份交付一次（闸门不误杀）', async () => {
  const { store, rounds, stats, open } = bench();
  const a = open('A');
  rounds.push({ roundId: 10, completedSeq: 1, status: 'completed', reordered: false });
  await a.flush({ artistId: 1, roundId: 10 });

  assert.deepEqual(stats.A.notice, [10], '未被游标覆盖的轮照常交付');
  assert.equal(stats.A.views, 1);
  assert.equal(store.get('similarity_cursor_1'), '1');
});

test('684 迟到广播早于共享游标：本会话仍交付一次，水位不回退', async () => {
  const { store, rounds, stats, open } = bench();
  store.set('similarity_cursor_1', '2');
  rounds.push(
    { roundId: 10, completedSeq: 1, status: 'completed', reordered: false },
    { roundId: 11, completedSeq: 2, status: 'completed', reordered: false },
  );
  const a = open('A');
  await a.flush({ artistId: 1, roundId: 10 });

  assert.deepEqual(stats.A.notice, [10], '另一会话已推进水位不构成本会话的消费记录');
  assert.equal(stats.A.views, 1);
  assert.equal(store.get('similarity_cursor_1'), '2', '较旧广播不得把共享水位写回 1');
});
