// 135—142：来源进度投影是纯函数——输入真实事实，输出状态键与数值；
// 不读库、不联网、不写状态。未知一律 null，不以 0 或猜测填充。
import test from 'node:test';
import assert from 'node:assert/strict';
import { progressFactKey, projectSourceProgress } from '../../../src/server/crawl/source-progress.js';

const project = (facts, accounts = [], stats = {}) => projectSourceProgress({
  sourceKeys: ['Y', 'P', 'D'],
  isMain: () => true,
  accounts,
  facts,
  stats,
  anomalies: new Set(),
});

const pAccount = { platform: 'P', accountUid: '42' };
const pFact = (patch = {}) => ({
  total: 10,
  processed: 4,
  boundary: null,
  cursor: null,
  exhausted: false,
  outcome: 'ok',
  evidence: 'profile_all',
  checkedAt: 100,
  ...patch,
});

test('135/136 Y 游标与本轮边界按真实事实；检查/保留取 counters，不拿游标差推算', () => {
  const facts = {
    [progressFactKey('Y', 'y1')]: {
      total: 3, processed: 3, boundary: '9003', cursor: '9001', exhausted: true, outcome: 'ok', checkedAt: 100,
    },
  };
  const [y] = project(facts, [{ platform: 'Y', accountUid: 'y1' }], { Y: { checked: 3, retained: 2 } });
  assert.equal(y.cursor, '9001');
  assert.equal(y.boundary, '9003');
  assert.equal(y.done, 'finished');
  assert.equal(y.checked, 3);
  assert.equal(y.retained, 2);
  assert.equal(y.candidates, null);
  assert.equal(y.processed, null);
});

test('135 无真实遍历事实 → 未知（null），有事未走完 → 未结束', () => {
  const [unknown] = project({}, []);
  assert.equal(unknown.done, null);
  assert.equal(unknown.cursor, null);
  assert.equal(unknown.boundary, null);
  const [unfinished] = project({
    [progressFactKey('Y', 'y1')]: { total: 5, processed: 2, exhausted: false, outcome: 'ok', checkedAt: 1 },
  }, [{ platform: 'Y', accountUid: 'y1' }]);
  assert.equal(unfinished.done, 'unfinished');
});

test('137/139 P 聚合五态：ok / pending / all_404 / no_uid / unknown，原因/证据/核对时间成组', () => {
  const noUid = project({}, []).find((row) => row.key === 'P');
  assert.equal(noUid.aggregateState, 'no_uid');
  assert.deepEqual(noUid.uidStates, []);

  const unknown = project({}, [pAccount]).find((row) => row.key === 'P');
  assert.equal(unknown.aggregateState, 'unknown');
  assert.deepEqual(unknown.uidStates, [{ uid: '42', state: 'pending' }]);

  const ok = project({ [progressFactKey('P', '42')]: pFact() }, [pAccount]).find((row) => row.key === 'P');
  assert.equal(ok.aggregateState, 'ok');
  assert.equal(ok.reason, 'ok');
  assert.equal(ok.evidence, 'profile_all');
  assert.equal(ok.checkedAt, 100);
  assert.deepEqual(ok.uidStates, [{ uid: '42', state: 'active' }]);

  const all404 = project({
    [progressFactKey('P', '42')]: pFact({ outcome: 'http_404' }),
  }, [pAccount]).find((row) => row.key === 'P');
  assert.equal(all404.aggregateState, 'all_404');
  assert.equal(all404.reason, 'http_404');
  assert.deepEqual(all404.uidStates, [{ uid: '42', state: 'dead' }]);

  const mixed = project({
    [progressFactKey('P', '42')]: pFact({ outcome: 'ok' }),
    [progressFactKey('P', '43')]: pFact({ outcome: 'http_404', checkedAt: 200 }),
  }, [pAccount, { platform: 'P', accountUid: '43' }]).find((row) => row.key === 'P');
  assert.equal(mixed.aggregateState, 'pending');
  assert.equal(mixed.reason, null);
  assert.equal(mixed.checkedAt, 200);
  assert.equal(mixed.candidates, 20, '142：画师整体候选数＝各 UID 真实候选之和');
  assert.equal(mixed.processed, 8);
  assert.equal(mixed.percent, 40);
  assert.deepEqual(mixed.uidStates, [
    { uid: '42', state: 'active' }, { uid: '43', state: 'dead' },
  ]);
});

test('137 P 候选进度只在总数已知非零且处理位置合法时给出；141/142 逐 UID 只三态、无候选数', () => {
  const p = project({
    [progressFactKey('P', '42')]: pFact({ total: 10, processed: 4 }),
  }, [pAccount]).find((row) => row.key === 'P');
  assert.equal(p.candidates, 10);
  assert.equal(p.processed, 4);
  assert.equal(p.percent, 40);
  for (const row of p.uidStates) assert.deepEqual(Object.keys(row).sort(), ['state', 'uid']);

  // 只在总数已知且非零、处理位置在合法区间内给百分比；否则未知（null），不以 0/推算填充。
  const percentOf = (fact) => project({
    [progressFactKey('P', '42')]: pFact(fact),
  }, [pAccount]).find((row) => row.key === 'P').percent;
  assert.equal(percentOf({ total: 0, processed: 0 }), null);
  assert.equal(percentOf({ total: 0, processed: 4 }), null);
  assert.equal(percentOf({ total: 10, processed: 11 }), null);
  assert.equal(percentOf({ total: 10, processed: -1 }), null);
  assert.equal(percentOf({ total: 10, processed: null }), null);
  assert.equal(percentOf({ total: 10, processed: 10 }), 100);
});

test('203 基本详情与逐页信息是独立字段；未知页总数/分子不虚构', () => {
  const p = project({
    [progressFactKey('P', '42')]: pFact(),
  }, [pAccount], { P: { validDetail: 0, basicDetail: 1, pageInfo: { complete: 4, total: 5 } } })
    .find((row) => row.key === 'P');
  assert.equal(p.validDetail, 0);
  assert.equal(p.basicDetail, 1);
  assert.deepEqual(p.pageInfo, { complete: 4, total: 5 });

  const unknown = project({}, [], { P: {} }).find((row) => row.key === 'P');
  assert.equal(unknown.basicDetail, null);
  assert.equal(unknown.pageInfo, null);
});
