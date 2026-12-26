// B05 M5 整改 r40（二审 r17 R17-01）：轮次读投影只回答一个问题——一轮对外长什么样（轮＋簇）。
// 判据＝共灭：移走该问题（删轮或删簇），本模块的全部输出必须一起失效。
// 最新完成轮身份与簇列表是两类独立的直转输出，归读面（分别取自轮店／簇店），
// 不寄生在合并投影模块里，因此删表后仍可用。
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createRoundView } from '../../../src/server/similarity/round-view.js';

const CARDS = [
  { workId: 1, pageKey: null, qualifiedNew: 1 },
  { workId: 2, pageKey: null, qualifiedNew: 0 },
];
const CLUSTERS = [{ anchor: { workId: 1, pageKey: null }, members: CARDS.map((card) => ({ ...card })) }];

function completedRound(db) {
  const stores = createSimilarityStores(db, { clock: () => 1000 });
  const round = stores.rounds.startRound({ artistId: 7, cards: CARDS, relatedRoundId: null });
  stores.commit.materializeRunningClusters({ roundId: round.roundId, build: () => CLUSTERS });
  stores.commit.completeRound({ roundId: round.roundId, build: () => CLUSTERS, decide: () => false });
  return { stores, roundId: round.roundId };
}

const VIEW_CALLS = {
  getRoundById: (view, roundId) => view.getRoundById({ roundId, artistId: 7 }),
  getLatestRound: (view) => view.getLatestRound(7),
  listCompletedRoundsAfter: (view) => view.listCompletedRoundsAfter(7, { afterCompletedSeq: 0, limit: 5 }),
};

test('676/R17-01 删簇两表：合并投影的全部输出一起失效', () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const { stores, roundId } = completedRound(db);
  db.exec('DROP TABLE similarity_cluster_member; DROP TABLE similarity_cluster;');

  for (const [name, call] of Object.entries(VIEW_CALLS)) {
    assert.throws(() => call(stores.view, roundId), /no such table: similarity_cluster/, `${name} 属合并投影，必须随簇问题失效`);
  }
});

test('676/R17-01 删轮两表：合并投影的全部输出一起失效', () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const { stores, roundId } = completedRound(db);
  db.exec('PRAGMA foreign_keys = OFF; DROP TABLE similarity_round_page; DROP TABLE similarity_round;');

  for (const [name, call] of Object.entries(VIEW_CALLS)) {
    assert.throws(() => call(stores.view, roundId), /no such table: similarity_round/, `${name} 属合并投影，必须随轮问题失效`);
  }
});

test('676/R17-01 投影模块只导出合并问题：两类直转输出不寄生于此', () => {
  const view = createRoundView({ rounds: {}, clusters: {} });
  assert.deepEqual(Object.keys(view).sort(), [
    'getLatestRound',
    'getRoundById',
    'listCompletedRoundsAfter',
  ], '移走「一轮对外长什么样」，本模块必须无剩余可用输出');
  assert.equal(view.getLatestCompletedRound, undefined, '最新完成轮身份属轮问题，不得寄生在合并投影');
  assert.equal(view.listClusters, undefined, '簇列表属簇问题，不得寄生在合并投影');
});

test('676/R17-01 导出面：投影只留合并三函数，读面另有五函数', () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const { stores, roundId } = completedRound(db);

  assert.deepEqual(Object.keys(stores.view).sort(), [
    'getLatestRound',
    'getRoundById',
    'listCompletedRoundsAfter',
  ]);
  assert.deepEqual(Object.keys(stores.ports.read).sort(), [
    'effectiveClustersOf',
    'getLatestCompletedRound',
    'getLatestRound',
    'getRoundById',
    'listClusters',
    'listCompletedRoundsAfter',
    'listDedupLinks',
  ]);
  assert.equal(stores.ports.read.getLatestRound(7).clusters.length, 1, '合并投影仍携带簇');
  assert.equal(stores.ports.read.getLatestCompletedRound(7).roundId, roundId);
});
