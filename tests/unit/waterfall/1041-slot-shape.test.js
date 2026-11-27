// B05 M5 整改 r36a（m5-plan:692④，二审 r14 N-03）：view 槽只重放 applied，不保存整份完成事实——
// 槽元素只有 roundId／attempts／phase。反证：视图重放不再读任何完成事实，核证 GET 不重发。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';

const SOURCE = new URL('../../../src/web/waterfall/similarity-session.js', import.meta.url);

test('N-03 槽字段只有 roundId/attempts/phase：视图重放不重取完成事实', async () => {
  const values = new Map([['similarity_cursor_1', '0']]);
  const notices = [];
  let gets = 0;
  let appliedCount = 0;
  let allowApply = false;
  const session = createSimilaritySession({
    fetchRound: async (artistId, roundId) => {
      gets += 1;
      return { artistId, roundId, status: 'completed', completedSeq: roundId, reordered: false };
    },
    fetchSince: async (_artistId, after = null) => {
      const rows = Number(after ?? -1) >= 1 ? [] : [{ roundId: 1, completedSeq: 1 }];
      return { rounds: rows, nextCompletedSeq: rows.length ? 1 : (after ?? 0) };
    },
    storage: { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)) },
    selectedArtists: () => [1],
    subscribeSelectionChanged: () => () => {},
    notify: (fact) => notices.push(fact),
  });
  session.subscribeApplied(() => {
    appliedCount += 1;
    return allowApply;
  });

  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 1 });
  assert.equal(gets, 1, '首次核证一次 GET');
  assert.equal(appliedCount, 1, '首次视图应用失败，登记 view 槽');

  allowApply = true;
  await session.flush();
  assert.equal(gets, 1, 'view 槽重放不得再取完成事实');
  assert.equal(appliedCount, 2, 'view 槽只重放 applied 一次');
  assert.deepEqual(notices.map((fact) => fact.roundId), [1], '重放不得重复通知');
  session.stop();
});

test('N-03 入槽与槽更新都不携带 fact 字段', () => {
  const source = fs.readFileSync(SOURCE, 'utf8');
  assert.match(source, /rows\.push\(\{ roundId, attempts: nextAttempts, phase \}\)/, '槽元素只含三项');
  assert.doesNotMatch(source, /\bfact:/, '入槽与更新不写完成事实');
  assert.doesNotMatch(source, /item\.fact|existing\.fact/, '出槽不回传完成事实');
});
