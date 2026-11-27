import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createPairExecutor } from '../../../src/server/similarity/executor.js';
import { createSimilarityRunner } from '../../../src/server/similarity/runner.js';
import { createSimilarityDrive } from '../../../src/server/similarity/drive.js';
import { createWaterfallRoutes } from '../../../src/server/waterfall/routes.js';

// GM-300/303：进页即真实启动（不只是预热）。路由处理器调用驱动，驱动开轮并立即推进；
// 用例只注入真实域对象，断言的是「路由 → 驱动 → runner → 持久层完成」这条真实链。
test('683 进页驱动：真实路由请求即开轮并推进到完成', async () => {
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
  const cards = [{ workId: 1, pageKey: null, qualifiedNew: 1 }, { workId: 2, pageKey: null }];
  const runner = createSimilarityRunner({
    repository: repository.ports.runner,
    executor,
    publish: () => {},
    cardsOf: () => cards,
    orderOf: ({ artistIds, clustersOf }) =>
      artistIds.flatMap((id) => (clustersOf(id) ?? []).flatMap((cluster) => cluster.members.map((member) => ({ card: member })))),
    relatedRoundOf: () => null,
    roundSettledOf: () => true,
    warmAdmitted: () => {},
  });
  const drive = createSimilarityDrive({ runner, listSelection: () => [7] });
  const routes = createWaterfallRoutes({
    domain: { view: { buildView: () => ({ items: [] }), seekPage: () => ({ ok: true }) } },
    reveal: { revealByRelPath: () => {} },
    drive,
  });
  const entry = routes.find((route) => route.method === 'GET' && route.path === '/api/waterfall');
  entry.handler({ query: new Map() });

  for (let i = 0; i < 200 && repository.view.getLatestRound(7)?.status !== 'completed'; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  const round = repository.view.getLatestRound(7);
  assert.equal(round.status, 'completed', '进页必须真实推进，不只预热');
  assert.equal(round.completedSeq, 1);
  assert.equal(repository.pairs.listCompletedPairFacts(7).length, 1);
});
