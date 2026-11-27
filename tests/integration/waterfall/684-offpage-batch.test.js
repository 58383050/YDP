// B05 M5 整改 r36a（m5-plan:689／:692③，二审 r14 N-01）：离页（零订阅者）不是停止条件——
// 普通批次继续逐轮交付、游标照常推进；每轮只留一条 view 槽，回挂时全部重放。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';

test('N-01 离页两轮：R5、R6 都交付、水位到 6；回挂后两条 view 槽中各重放一次', async () => {
  const values = new Map([['similarity_cursor_1', '4']]);
  const notices = [];
  const rounds = [5, 6];
  let applied = 0;
  const session = createSimilaritySession({
    fetchRound: async (artistId, roundId) => ({
      artistId, roundId, status: 'completed', completedSeq: roundId, reordered: false,
    }),
    fetchSince: async (_artistId, after = null) => {
      const rows = rounds.filter((roundId) => roundId > Number(after ?? -1))
        .map((roundId) => ({ roundId, completedSeq: roundId }));
      return { rounds: rows, nextCompletedSeq: rows.length ? rows[rows.length - 1].completedSeq : Number(after ?? 0) };
    },
    storage: { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)) },
    selectedArtists: () => [1],
    subscribeSelectionChanged: () => () => {},
    notify: (fact) => notices.push(fact),
  });
  session.start();

  await session.flush();
  await session.flush();

  assert.deepEqual(
    notices.map((fact) => [fact.artistId, fact.roundId, fact.completedSeq]),
    [[1, 5, 5], [1, 6, 6]],
    '离页两轮都交付、各一次',
  );
  assert.equal(values.get('similarity_cursor_1'), '6', '离页时水位照常推进到 6');

  session.subscribeApplied(() => {
    applied += 1;
    return true;
  });
  await session.flush();
  assert.equal(applied, 2, '回挂重放两条 view 槽');
  assert.equal(notices.length, 2, '重放不得重复通知');
  assert.equal(values.get('similarity_cursor_1'), '6', '重放不得重写游标');
  session.stop();
});
