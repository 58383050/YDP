// B05 M5 r36b（G-01）：物化整体替换不得重发既有簇身份；簇 id 只由持久层给出，
// 同一锚点在纯重入时复用旧行 id，已发布事件的 clusterId 在 running 当前集合恒可解析。
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createPairExecutor } from '../../../src/server/similarity/executor.js';
import { createSimilarityRunner } from '../../../src/server/similarity/runner.js';
import { changedClusterOf } from '../../../src/server/similarity/cluster.js';

const card = (workId, qualifiedNew) => ({ workId, pageKey: null, qualifiedNew });
const groupsOf = (events) => events.filter((event) => event.kind === 'similarity-group');

function setup({ cards, matchOfPair }) {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createSimilarityStores(db, { clock: () => 1000 });
  const executor = createPairExecutor({
    repository: repository.ports.executor,
    metricsOfPair: async (left, right) => ({ left: left[0], right: right[0] }),
    comparePair: ({ left, right }) => (matchOfPair(left, right) ? 'match' : 'no_match'),
    factsOf: async (pair) => [
      { workId: pair.workId, pageKey: pair.pageKey, cover: Buffer.from([pair.workId]), coverState: 'ready' },
      { workId: pair.peerWorkId, pageKey: pair.peerPageKey, cover: Buffer.from([pair.peerWorkId]), coverState: 'ready' },
    ],
  });
  const events = [];
  const runner = createSimilarityRunner({
    repository: repository.ports.runner,
    executor,
    publish: (detail) => events.push(detail),
    cardsOf: () => cards,
    orderOf: () => [],
    relatedRoundOf: () => 1,
    roundSettledOf: () => false,
    warmAdmitted: () => {},
  });
  return { db, repository, runner, events };
}

test('G-01 重入：同一成员集合两次物化后 clusterId 不变且可解析', async () => {
  const cards = [card(1, 1), card(2, 0), card(3, 1), card(4, 0)];
  const { repository, runner, events } = setup({
    cards,
    matchOfPair: (left, right) => {
      const pair = new Set([left, right]);
      return (pair.has(1) && pair.has(2)) || (pair.has(3) && pair.has(4));
    },
  });
  const roundId = runner.startForSelection([7])[7];
  await runner.runPending({ artistId: 7 });

  const firstIds = repository.clusters.listClusters(roundId).map((cluster) => cluster.id);
  const firstGroups = groupsOf(events);
  assert.equal(firstIds.length, 2, '4 张卡、2 对匹配应形成两个簇');
  assert.equal(firstGroups.length, 1, '首次物化只发一条逐组事件');
  assert.ok(firstIds.includes(firstGroups[0].clusterId), '首次事件的 clusterId 必须在当前集合解析');

  const before = repository.clusters.listClusters(roundId);
  await runner.runPending({ artistId: 7 });
  const after = repository.clusters.listClusters(roundId);
  const secondIds = after.map((cluster) => cluster.id);

  assert.deepEqual(secondIds, firstIds, '同一成员集合纯重入后簇 id 必须逐一相同');
  assert.equal(groupsOf(events).length, 1, '纯重入不得发新的逐组事件');
  assert.ok(secondIds.includes(firstGroups[0].clusterId), '已发布事件的 clusterId 在重入后仍可解析');
  assert.equal(changedClusterOf(before, after), null, '同一投影的 before/after 判据必须为无变化');
});

test('G-01 增量：第三次物化只发新增簇，旧簇 id 不变', async () => {
  const cards = [card(1, 1), card(2, 0), card(3, 1)];
  const { repository, runner, events } = setup({
    cards,
    matchOfPair: (left, right) => {
      const pair = new Set([left, right]);
      return (pair.has(1) && pair.has(2)) || (pair.has(3) && pair.has(4));
    },
  });
  const roundId = runner.startForSelection([7])[7];
  await runner.runPending({ artistId: 7 });

  const oneshot = repository.clusters.listClusters(roundId).map((cluster) => cluster.id);
  assert.equal(oneshot.length, 1, '初始只有 1 对匹配');
  assert.equal(groupsOf(events).length, 1);

  await runner.runPending({ artistId: 7 });
  assert.equal(groupsOf(events).length, 1, '第二次纯重入不发事件');
  assert.deepEqual(repository.clusters.listClusters(roundId).map((cluster) => cluster.id), oneshot);

  repository.rounds.expandRunningRound({ roundId, pages: [card(4, 1)] });
  await runner.runPending({ artistId: 7 });

  const thirdIds = repository.clusters.listClusters(roundId).map((cluster) => cluster.id);
  const groups = groupsOf(events);
  assert.equal(thirdIds.length, 2, '第三次新增一对后应有两个簇');
  assert.equal(groups.length, 2, '第三次只发新增簇一条事件');
  assert.ok(thirdIds.includes(oneshot[0]), '旧簇 id 在新增簇后保持不变');
  assert.ok(thirdIds.includes(groups[1].clusterId), '新增事件的 clusterId 必须在当前集合解析');
  assert.notEqual(groups[1].clusterId, oneshot[0], '新增事件必须指向新增簇');
});
