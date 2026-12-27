import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createPairExecutor } from '../../../src/server/similarity/executor.js';
import { createSimilarityRunner } from '../../../src/server/similarity/runner.js';

// GM-300/302：发布前轮在结算前必须把「扩展进来的成员」的必要对跑完。
// 旧实现用扩展前的页集做完成判定，新页入账后仍会直接发完成。
function pairKeyOf(pair) {
  return [pair.workId, pair.peerWorkId].sort((a, b) => a - b).join('~');
}

function setup(missing = 'pending') {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createSimilarityStores(db, { clock: () => 1000 });
  const pages = [
    { workId: 1, pageKey: null, qualifiedNew: 1 },
    { workId: 2, pageKey: null, qualifiedNew: 0 },
  ];
  const readyKeys = new Set();
  let settled = false;
  const evaluated = [];
  const events = [];
  const executor = createPairExecutor({
    repository: repository.ports.executor,
    metricsOfPair: async () => ({}),
    comparePair: () => 'match',
    factsOf: async (pair) => {
      const key = pairKeyOf(pair);
      evaluated.push(key);
      if (missing instanceof Error) throw missing;
      const state = readyKeys.has(key) ? 'ready' : missing;
      return [
        { workId: pair.workId, pageKey: pair.pageKey, cover: Buffer.alloc(8), coverState: state },
        { workId: pair.peerWorkId, pageKey: pair.peerPageKey, cover: Buffer.alloc(8), coverState: state },
      ];
    },
  });
  const runner = createSimilarityRunner({
    repository: repository.ports.runner,
    executor,
    publish: (detail) => events.push(detail),
    cardsOf: () => pages,
    orderOf: ({ artistIds, clustersOf }) =>
      artistIds.flatMap((id) => (clustersOf(id) ?? []).flatMap((cluster) => cluster.members.map((member) => ({ card: member })))),
    relatedRoundOf: () => 101,
    roundSettledOf: () => settled,
    warmAdmitted: () => {},
  });
  return {
    repository,
    runner,
    pages,
    evaluated,
    events,
    setReady: (...keys) => {
      readyKeys.clear();
      for (const key of keys) readyKeys.add(key);
    },
    setSettled: (value) => { settled = value; },
  };
}

test('683/685 扩展成员后先完成新增必要对，再结算', async () => {
  const { repository, runner, pages, evaluated, events, setReady, setSettled } = setup();
  runner.startForSelection([7]);
  await runner.runPending({ artistId: 7 });
  assert.equal(repository.view.getLatestRound(7).status, 'running', '封面未就位不得结算');

  pages.push({ workId: 3, pageKey: null });
  setSettled(true);
  setReady('1~2', '1~3', '2~3');
  await runner.runPending({ artistId: 7 });

  const round = repository.view.getLatestRound(7);
  assert.equal(round.status, 'completed');
  assert.deepEqual(repository.rounds.listRoundPages(round.roundId).map((page) => page.workId).sort(), [1, 2, 3]);
  const completed = repository.pairs.listCompletedPairFacts(7)
    .map((fact) => [fact.workId, fact.peerWorkId].sort((a, b) => a - b).join('~'))
    .sort();
  assert.deepEqual(completed, ['1~2', '1~3', '2~3'], '扩展成员的必要对必须全部落账');
  assert.ok(evaluated.includes('1~3') && evaluated.includes('2~3'));
  assert.equal(events.filter((event) => event.kind === 'similarity-complete').length, 1);
});

for (const missing of ['pending', 'unavailable']) {
  test(`683/684 ${missing} covers do not block original or expanded pairs`, async () => {
    const { repository, runner, pages, evaluated, events, setReady, setSettled } = setup(missing);
    runner.startForSelection([7]);
    pages.push({ workId: 3, pageKey: null });
    setReady('1~3');
    setSettled(true);
    await runner.runPending({ artistId: 7 });
    await runner.runPending({ artistId: 7 });
    assert.equal(repository.view.getLatestRound(7).status, 'completed');
    assert.deepEqual(evaluated.sort(), ['1~2', '1~3', '2~3']);
    assert.deepEqual(repository.pairs.listCompletedPairFacts(7).map(pairKeyOf), ['1~3']);
    assert.equal(events.filter(event => event.kind === 'similarity-complete').length, 1);
  });
}

test('684 unrelated execution failures remain pending', async () => {
  const { repository, runner, setSettled, events } = setup(new Error('comparator failure'));
  runner.startForSelection([7]);
  setSettled(true);
  await runner.runPending({ artistId: 7 });
  assert.equal(repository.view.getLatestRound(7).status, 'running');
  assert.equal(events.some(event => event.kind === 'similarity-complete'), false);
});
