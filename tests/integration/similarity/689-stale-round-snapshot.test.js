import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createPairExecutor } from '../../../src/server/similarity/executor.js';
import { createSimilarityRunner } from '../../../src/server/similarity/runner.js';

// GM-301/320：完成的轮是终态。推进入口先取轮列表，随后逐个 await —— 第一轮挂起时，
// 另一入口可以完成第二轮；本入口手里的旧行对象仍是 running。真正的权威只能是持久层的
// 轮状态与当前页集（事务内条件读），陈旧入口不得再扩页、替换簇、推进完成序或发通知。

function readyFacts(pair) {
  return [
    { workId: pair.workId, pageKey: pair.pageKey, cover: Buffer.alloc(8), coverState: 'ready' },
    { workId: pair.peerWorkId, pageKey: pair.peerPageKey, cover: Buffer.alloc(8), coverState: 'ready' },
  ];
}

function createRunners({ db, repository, executor, cards, artistId = 7 }) {
  const events = [];
  const make = () =>
    createSimilarityRunner({
      repository: repository.ports.runner,
      executor,
      publish: (detail) => events.push(detail),
      cardsOf: () => cards,
      orderOf: ({ artistIds, clustersOf }) =>
        artistIds.flatMap((id) => (clustersOf(id) ?? []).flatMap((cluster) => cluster.members.map((member) => ({ card: member })))),
      relatedRoundOf: () => null,
      roundSettledOf: () => false,
      warmAdmitted: () => {},
    });
  return { first: make(), second: make(), events };
}

test('689 陈旧入口不再改写已完成轮的页集、簇、完成序与通知', async () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createSimilarityStores(db, { clock: () => 1000 });
  const cards = [
    { workId: 1, pageKey: null },
    { workId: 2, pageKey: null },
    { workId: 3, pageKey: null },
    { workId: 4, pageKey: null },
    { workId: 5, pageKey: null },
  ];
  const roundOne = repository.rounds.startRound({ artistId: 7, cards: cards.slice(0, 4), relatedRoundId: 101 });
  const roundTwo = repository.rounds.startRound({ artistId: 7, cards: cards.slice(4), relatedRoundId: null });
  assert.notEqual(roundOne.roundId, roundTwo.roundId, '两轮并存');

  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  let blockedResolve;
  const blocked = new Promise((resolve) => { blockedResolve = resolve; });
  let firstEvaluation = true;
  const executor = createPairExecutor({
    repository: repository.ports.executor,
    metricsOfPair: async () => ({}),
    comparePair: () => 'match',
    factsOf: async (pair) => {
      if (firstEvaluation) {
        firstEvaluation = false;
        blockedResolve();
        await gate;
      }
      return readyFacts(pair);
    },
  });
  const { first, second, events } = createRunners({ db, repository, executor, cards });

  // 入口 A：入口快照含两轮；第一轮第一对挂起。
  const staleRun = first.runPending({ artistId: 7 });
  await blocked;

  // 他入口完成第二轮（only running round related_round_id IS NULL）。
  await second.runPending({ artistId: 7, crawlRoundId: null });
  const done = repository.view.getRoundById({ roundId: roundTwo.roundId, artistId: 7 });
  assert.equal(done.status, 'completed');
  const pagesBefore = repository.rounds.listRoundPages(roundTwo.roundId);
  const clustersBefore = repository.clusters.listClusters(roundTwo.roundId);
  assert.ok(pagesBefore.length > 0);
  assert.ok(clustersBefore.length > 0);

  // 完成后再有新页进入已准入读面；陈旧入口若继续推进就会扩页、整轮替换簇。
  cards.push({ workId: 6, pageKey: null });
  release();
  await staleRun;

  const after = repository.view.getRoundById({ roundId: roundTwo.roundId, artistId: 7 });
  assert.deepEqual(repository.rounds.listRoundPages(roundTwo.roundId), pagesBefore, '已完成轮页集不得变化');
  assert.deepEqual(repository.clusters.listClusters(roundTwo.roundId), clustersBefore, '已完成轮簇不得被替补');
  assert.equal(after.completedSeq, done.completedSeq, 'completedSeq 不得再变化');
  assert.equal(after.reordered, done.reordered);
  assert.equal(events.filter((event) => event.kind === 'similarity-complete' && event.roundId === roundTwo.roundId).length, 1);
});
