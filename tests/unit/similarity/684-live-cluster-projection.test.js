// B05 M5 整改 r4c（R2-B08）：running 轮的簇重建只有一处投影——读面（getLatestRound）
// 与物化写面必须得到同一结果，不得各拼一套页/页对事实。
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createPairExecutor } from '../../../src/server/similarity/executor.js';
import { createSimilarityRunner } from '../../../src/server/similarity/runner.js';

test('684 running 轮读面与物化面同源：簇集合逐字段相等', async () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createSimilarityStores(db, { clock: () => 1000 });
  const cards = [
    { workId: 1, pageKey: null, qualifiedNew: 1 },
    { workId: 2, pageKey: null, qualifiedNew: 0 },
  ];
  const executor = createPairExecutor({
    repository: repository.ports.executor,
    metricsOfPair: async () => ({}),
    comparePair: () => 'match',
    factsOf: async (pair) => [
      { workId: pair.workId, pageKey: pair.pageKey, cover: Buffer.alloc(8), coverState: 'ready' },
      { workId: pair.peerWorkId, pageKey: pair.peerPageKey, cover: Buffer.alloc(8), coverState: 'ready' },
    ],
  });
  const runner = createSimilarityRunner({
    repository: repository.ports.runner,
    executor,
    publish: () => {},
    cardsOf: () => cards,
    orderOf: () => [],
    relatedRoundOf: () => 1,
    // 相关抓取轮未结算：轮停在 running，物化已发生、完成未发生。
    roundSettledOf: () => false,
    warmAdmitted: () => {},
  });
  const roundId = runner.startForSelection([7])[7];
  await runner.runPending({ artistId: 7 });

  const round = repository.view.getLatestRound(7);
  assert.equal(round.status, 'running');
  assert.deepEqual(
    round.clusters.map((cluster) => ({ anchor: cluster.anchor, members: cluster.members })),
    repository.clusters.listClusters(roundId).map((cluster) => ({ anchor: cluster.anchor, members: cluster.members })),
  );
  assert.deepEqual(
    round.clusters.map((cluster) => cluster.members.map((member) => member.workId).sort()),
    [[1, 2]],
  );
});
