import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createPairExecutor } from '../../../src/server/similarity/executor.js';
import { createSimilarityRunner } from '../../../src/server/similarity/runner.js';

// GM-304：重启恢复是真实驱动——不重开页面、也不依赖当前勾选；持久层的 running 轮直接续跑。
test('687 恢复驱动：未重开页面且不在当前勾选也续跑到完成', async () => {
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
    cardsOf: () => [],
    orderOf: ({ artistIds, clustersOf }) =>
      artistIds.flatMap((id) => (clustersOf(id) ?? []).flatMap((cluster) => cluster.members.map((member) => ({ card: member })))),
    relatedRoundOf: () => null,
    roundSettledOf: () => true,
    warmAdmitted: () => {},
  });
  repository.rounds.startRound({
    artistId: 7,
    cards: [{ workId: 1, pageKey: null, qualifiedNew: 1 }, { workId: 2, pageKey: null }],
    relatedRoundId: null,
  });

  runner.resume();
  for (let i = 0; i < 200 && repository.view.getLatestRound(7).status !== 'completed'; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  const round = repository.view.getLatestRound(7);
  assert.equal(round.status, 'completed');
  assert.equal(round.completedSeq, 1);
  assert.equal(repository.pairs.listCompletedPairFacts(7).length, 1);
  assert.equal(events.filter((event) => event.kind === 'similarity-complete').length, 1);
});
