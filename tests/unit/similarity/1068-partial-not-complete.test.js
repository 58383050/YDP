import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createPairExecutor } from '../../../src/server/similarity/executor.js';
import { createSimilarityRunner } from '../../../src/server/similarity/runner.js';

// RUN-02：「部分成功先发布不得宣称检索整轮完成」——相关抓取轮未结算时只发组事件，
// 不迁移 running→completed、不发 similarity-complete；结算后才完成且只发一次。
test('1068 部分成功先发布不得宣称整轮完成', async () => {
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
  let settled = false;
  const runner = createSimilarityRunner({
    repository: repository.ports.runner,
    executor,
    publish: (detail) => events.push(detail),
    cardsOf: () => [{ workId: 1, pageKey: null, qualifiedNew: 1 }, { workId: 2, pageKey: null }],
    orderOf: ({ artistIds, clustersOf }) =>
      artistIds.flatMap((id) => (clustersOf(id) ?? []).flatMap((cluster) => cluster.members.map((member) => ({ card: member })))),
    relatedRoundOf: () => 5,
    roundSettledOf: () => settled,
    warmAdmitted: () => {},
  });
  runner.startForSelection([7]);
  await runner.runPending({ artistId: 7 });
  const completes = () => events.filter((event) => event.kind === 'similarity-complete');
  assert.equal(completes().length, 0, '相关轮未结算不得发完成通知');
  assert.equal(repository.view.getLatestRound(7).status, 'running', '不得宣称整轮完成');

  settled = true;
  await runner.runPending({ artistId: 7 });
  assert.equal(repository.view.getLatestRound(7).status, 'completed');
  assert.equal(completes().length, 1, '完成只通知一次');
});
