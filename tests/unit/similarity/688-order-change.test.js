import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { orderChanged } from '../../../src/server/similarity/cluster.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createPairExecutor } from '../../../src/server/similarity/executor.js';
import { createSimilarityRunner } from '../../../src/server/similarity/runner.js';

test('688 顺序变化判定：成员数变化也算变化', () => {
  assert.equal(orderChanged(['a'], ['a', 'b']), true);
  assert.equal(orderChanged([], []), false);
});

// GM-319：完成时是否重排只由「完成前生效全序 vs 本轮最终全序」决定，且这条判定走同一
// orderChanged；runner 是它唯一的生产调用方（不再另存一套 JSON 串比较）。
async function runRoundWith({ cards, baseOrder, entryKeyOf = () => undefined }) {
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
  // 全序投影：簇块连续并前置（与 WF/ORDER 同形的「簇块连续」），非簇条目按固定基准序。
  // entryKey 模拟 WF/ORDER 条目里的派生键（postedAt 等）：同一次可见序列的两次求值之间
  // 派生值可以变（簇块定位时间物化前为 null、物化后有值），它不属可见序列本身。
  const orderOf = ({ artistIds, clustersOf }) => artistIds.flatMap((artistId) => {
    const clusters = clustersOf(artistId) ?? [];
    const clustered = clusters.flatMap((cluster) => cluster.members.map((member) => ({ card: member, key: entryKeyOf(member) })));
    const inCluster = new Set(clustered.map((entry) => `${entry.card.workId}|${entry.card.pageKey ?? ''}`));
    const rest = baseOrder
      .filter((card) => !inCluster.has(`${card.workId}|${card.pageKey ?? ''}`))
      .map((card) => ({ card, key: entryKeyOf(card) }));
    return [...clustered, ...rest];
  });
  const runner = createSimilarityRunner({
    repository: repository.ports.runner,
    executor,
    publish: (detail) => events.push(detail),
    cardsOf: () => cards,
    orderOf,
    relatedRoundOf: () => null,
    roundSettledOf: () => true,
    warmAdmitted: () => {},
  });
  runner.startForSelection([7]);
  await runner.runPending({ artistId: 7 });
  return { repository, events };
}

test('688 经 runner：全序变化才 reordered，通知载荷同源', async () => {
  const cards = [
    { workId: 1, pageKey: null, qualifiedNew: 1 },
    { workId: 2, pageKey: null, qualifiedNew: 0 },
    { workId: 3, pageKey: null, qualifiedNew: 0 },
  ];
  // 基准序 3,2,1：本轮成簇后簇块前置为 1,2,3 → 全序确实变化。
  const { repository, events } = await runRoundWith({ cards, baseOrder: [cards[2], cards[1], cards[0]] });
  const complete = events.filter((event) => event.kind === 'similarity-complete');
  assert.equal(complete.length, 1);
  assert.equal(complete[0].reordered, true);
  assert.equal(repository.view.getLatestRound(7).reordered, true);
});

test('688 经 runner：全序未变则 reordered=false（判定可能为假）', async () => {
  const cards = [
    { workId: 1, pageKey: null, qualifiedNew: 1 },
    { workId: 2, pageKey: null, qualifiedNew: 0 },
  ];
  // 基准序 1,2 与本轮成簇后的簇块序相同 → 不重排。
  const { repository, events } = await runRoundWith({ cards, baseOrder: [cards[0], cards[1]] });
  const complete = events.filter((event) => event.kind === 'similarity-complete');
  assert.equal(complete.length, 1);
  assert.equal(complete[0].reordered, false);
  assert.equal(repository.view.getLatestRound(7).reordered, false);
});

// GM-319：reordered 只由「可见全序」决定。完成前求值时簇尚未物化（成员派生键为 null），
// 完成后簇块带上了定位时间——两次求值的条目对象因此不同，但可见序列完全相同，不算重排。
test('688 经 runner：条目派生键变化不算重排（只比可见序列）', async () => {
  const cards = [
    { workId: 1, pageKey: null, qualifiedNew: 1 },
    { workId: 2, pageKey: null, qualifiedNew: 0 },
  ];
  let calls = 0;
  const { repository, events } = await runRoundWith({
    cards,
    baseOrder: [cards[0], cards[1]],
    entryKeyOf: () => {
      calls += 1;
      return { postedAt: calls <= cards.length ? null : 100 };
    },
  });
  const complete = events.filter((event) => event.kind === 'similarity-complete');
  assert.equal(complete.length, 1);
  assert.equal(complete[0].reordered, false);
  assert.equal(repository.view.getLatestRound(7).reordered, false);
});
