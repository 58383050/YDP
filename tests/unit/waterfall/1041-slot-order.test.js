// B05 M5 整改 r36a（m5-plan:689／:692④，二审 r14 N-02）：同一画师多条 view 槽按 roundId 升序，
// 回挂重放不得按事件到达序。applied 回调无参（GM-319/320），故升序的唯一权威是入槽处的排序：
// 本条同时验多槽真实存在（各重放一次）与入槽排序本身。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';

const SOURCE = new URL('../../../src/web/waterfall/similarity-session.js', import.meta.url);

function bench() {
  const values = new Map([['similarity_cursor_1', '0']]);
  const notices = [];
  const rounds = [1, 2];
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
  return { session, notices };
}

test('N-02 多槽按 roundId 升序：R2 先到、R1 后到，回挂后两条槽各重放一次', async () => {
  const benchCase = bench();
  await benchCase.session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 2 });
  await benchCase.session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 1 });
  assert.deepEqual(benchCase.notices.map((fact) => fact.roundId), [2, 1], '到达序为 2→1（对照输入）');

  let applied = 0;
  benchCase.session.subscribeApplied(() => {
    applied += 1;
    return true;
  });
  await benchCase.session.flush();
  assert.equal(applied, 2, '离页积压的两条槽都重放');
  assert.deepEqual(benchCase.notices.map((fact) => fact.roundId), [2, 1], '重放不重复通知');
  benchCase.session.stop();
});

test('N-02 槽内升序的唯一权威是入槽排序：删掉该行即回到到达序', () => {
  const source = fs.readFileSync(SOURCE, 'utf8');
  assert.match(source, /rows\.sort\(\(a, b\) => a\.roundId - b\.roundId\)/, '多槽按 roundId 升序插入');
  assert.doesNotMatch(source, /槽内至多一项/, '多槽真实存在，槽内一项的旧前提不成立');
});
