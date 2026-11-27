import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';

function roundOf(repository, artistId = 7) {
  return repository.rounds.startRound({
    artistId,
    cards: [
      { workId: 1, pageKey: null, qualifiedNew: 1 },
      { workId: 2, pageKey: null, qualifiedNew: 0 },
      { workId: 3, pageKey: null, qualifiedNew: 0 },
      { workId: 4, pageKey: null, qualifiedNew: 0 },
    ],
  });
}

// GM-031/034/070：整轮的多簇必须同时存在于持久层（落位由簇投影驱动，少一簇＝少一处落位）。
test('676/679/680 同轮多簇全部落账：整轮一次替换，不逐簇互相清除', () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createSimilarityStores(db, { clock: () => 1000 });
  const round = roundOf(repository);
  repository.commit.materializeRunningClusters({
    roundId: round.roundId,
    build: () => [
      { anchor: { workId: 1, pageKey: null }, members: [{ workId: 1, pageKey: null, qualifiedNew: 1 }, { workId: 2, pageKey: null, qualifiedNew: 0 }] },
      { anchor: { workId: 3, pageKey: null }, members: [{ workId: 3, pageKey: null, qualifiedNew: 0 }, { workId: 4, pageKey: null, qualifiedNew: 0 }] },
    ],
  });
  const clusters = repository.clusters.listClusters(round.roundId);
  assert.equal(clusters.length, 2);
  assert.deepEqual(clusters.map((cluster) => cluster.members.length), [2, 2]);
  assert.deepEqual(clusters[0].anchor, { workId: 1, pageKey: null });
  assert.deepEqual(clusters[1].anchor, { workId: 3, pageKey: null });
});

test('676/679/680 整轮替换语义：同一轮再存一次，旧簇整体消失且不残留成员', () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createSimilarityStores(db, { clock: () => 1000 });
  const round = roundOf(repository);
  repository.commit.materializeRunningClusters({
    roundId: round.roundId,
    build: () => [
      { anchor: { workId: 1, pageKey: null }, members: [{ workId: 1, pageKey: null, qualifiedNew: 1 }, { workId: 2, pageKey: null, qualifiedNew: 0 }] },
      { anchor: { workId: 3, pageKey: null }, members: [{ workId: 3, pageKey: null, qualifiedNew: 0 }] },
    ],
  });
  repository.commit.materializeRunningClusters({
    roundId: round.roundId,
    build: () => [{ anchor: { workId: 3, pageKey: null }, members: [{ workId: 3, pageKey: null, qualifiedNew: 0 }, { workId: 4, pageKey: null, qualifiedNew: 0 }] }],
  });
  const clusters = repository.clusters.listClusters(round.roundId);
  assert.equal(clusters.length, 1);
  assert.deepEqual(clusters[0].members.map((member) => member.workId), [3, 4]);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM similarity_cluster_member').get().n, 2);
});
