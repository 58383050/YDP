// B05 M5 整改 r45（二审 r18 R18-02）：店侧 listPairFailures 已撤（无生产读者），
// 失败行的生产读面唯一＝pairs.listPairFacts(roundId)（端口 runner.listPairFacts，消费方 runner.js）。
// 本文件只回答一个问题：失败行经该生产读面读回时，身份列与 reason 是否完整、是否按轮与页区分。
// 必要页对过滤（m5-plan.md:95「页对键 ∈ necessaryPairs」）随 gates 消费方归 @B04，
// 不在此重建第二套查询，也不在店侧留无人读的公开键。
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';

const ARTIST = 7;

function setup() {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const stores = createSimilarityStores(db, { clock: () => 1000 });
  const fail = (roundId, pair, reason = 'cover_unavailable') =>
    stores.pairs.recordPairFailure({ artistId: ARTIST, roundId, pairOrigin: 'new', ...pair, reason });
  return { stores, fail };
}

test('683 失败行经生产读面读回：state/origin/reason 三列完整', () => {
  const { stores, fail } = setup();
  fail(40, { workId: 1, pageKey: null, peerWorkId: 2, peerPageKey: null });

  const rows = stores.pairs.listPairFacts(40).map((row) => ({ ...row }));
  assert.deepEqual(rows, [{
    workId: 1, pageKey: null, peerWorkId: 2, peerPageKey: null,
    pairResult: null, pairState: 'failed', pairOrigin: 'new', reason: 'cover_unavailable',
  }]);
});

test('683 生产读面按轮隔离，且反向写入同键只留一行', () => {
  const { stores, fail } = setup();
  fail(40, { workId: 2, pageKey: null, peerWorkId: 1, peerPageKey: null });
  fail(41, { workId: 5, pageKey: null, peerWorkId: 6, peerPageKey: null });

  assert.equal(stores.pairs.listPairFacts(40).length, 1);
  assert.equal(stores.pairs.listPairFacts(41).length, 1);
  assert.equal(stores.pairs.listPairFacts(40)[0].workId, 1, '无序页对按规范化身份落账');
});

test('683 生产读面按 pageKey 区分同 workId 的不同页', () => {
  const { stores, fail } = setup();
  fail(40, { workId: 6, pageKey: 'p2', peerWorkId: 7, peerPageKey: null });

  const rows = stores.pairs.listPairFacts(40);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].pageKey, 'p2');
  assert.equal(rows[0].reason, 'cover_unavailable');
});

test('683 生产读面不返回 completed 行的 reason 残留，failed 与 completed 互不覆盖', () => {
  const { stores, fail } = setup();
  fail(40, { workId: 3, pageKey: null, peerWorkId: 4, peerPageKey: null }, 'cover_unavailable');
  stores.pairs.savePairFact({
    artistId: ARTIST, roundId: 40, pairResult: 'match', pairState: 'completed', pairOrigin: 'new',
    workId: 3, pageKey: null, peerWorkId: 4, peerPageKey: null,
  });

  const rows = stores.pairs.listPairFacts(40);
  assert.equal(rows.length, 1, '同键只留一份事实');
  assert.equal(rows[0].pairState, 'completed', '后续成功同键更新为 completed');
  assert.equal(rows[0].reason, null, '完成行不携带失败 reason');
});
