import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createPairExecutor } from '../../../src/server/similarity/executor.js';
import { createSimilarityRunner } from '../../../src/server/similarity/runner.js';

function setup() {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createSimilarityStores(db, { clock: () => 1000 });
  const executor = createPairExecutor({
    repository: repository.ports.executor,
    metricsOfPair: async () => ({}),
    comparePair: () => 'match',
    factsOf: async (pair) => [
      { workId: pair.workId, pageKey: pair.pageKey, cover: Buffer.alloc(8), coverState: 'ready' },
      { workId: pair.peerWorkId, pageKey: pair.peerPageKey, cover: Buffer.alloc(8), coverState: 'ready' },
    ],
  });
  const events = [];
  const runner = createSimilarityRunner({
    repository: repository.ports.runner,
    executor,
    publish: (detail) => events.push(detail),
    cardsOf: () => [{ workId: 1, pageKey: null, qualifiedNew: 1 }, { workId: 2, pageKey: null, qualifiedNew: 0 }],
    orderOf: () => [],
    relatedRoundOf: () => null,
    roundSettledOf: () => true,
    warmAdmitted: () => {},
  });
  return { repository, runner, events };
}

// GM-301/320：完成是终态；后续推进不得把已完成轮再完成一遍、不得重复发完成通知。
test('684/686 第二次 runPending 不推进 completedSeq、不重复发完成事件', async () => {
  const { repository, runner, events } = setup();
  runner.startForSelection([7]);
  await runner.runPending({ artistId: 7 });
  const first = repository.view.getLatestRound(7);
  assert.equal(first.status, 'completed');
  const completedEventsAfterFirst = events.filter((event) => event.kind === 'similarity-complete').length;
  assert.equal(completedEventsAfterFirst, 1);

  await runner.runPending({ artistId: 7 });
  const second = repository.view.getLatestRound(7);
  assert.equal(second.completedSeq, first.completedSeq);
  assert.equal(events.filter((event) => event.kind === 'similarity-complete').length, completedEventsAfterFirst);
});
