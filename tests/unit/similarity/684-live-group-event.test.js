// B05 M5 r35（GM-301 逐组实时更新）：物化既服务持久化，也作为下一次逐组事件的 before 投影。
// 唯一判据＝本次物化后的簇投影相对上一次物化是否变化；变化恰发一条 similarity-group，
// clusterCount 取同一次 listClusters 读面的当前簇集合大小（不是成员数、不是事件累加）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createPairExecutor } from '../../../src/server/similarity/executor.js';
import { createSimilarityRunner } from '../../../src/server/similarity/runner.js';

function setup({ cards, matchOfPair }) {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createSimilarityStores(db, { clock: () => 1000 });
  let pairCalls = 0;
  const executor = createPairExecutor({
    repository: repository.ports.executor,
    metricsOfPair: async (left, right) => ({ left: left[0], right: right[0] }),
    comparePair: ({ left, right }) => (matchOfPair(left, right) ? 'match' : 'no_match'),
    factsOf: async (pair) => {
      pairCalls += 1;
      return [
        { workId: pair.workId, pageKey: pair.pageKey, cover: Buffer.from([pair.workId]), coverState: 'ready' },
        { workId: pair.peerWorkId, pageKey: pair.peerPageKey, cover: Buffer.from([pair.peerWorkId]), coverState: 'ready' },
      ];
    },
  });
  const events = [];
  const runner = createSimilarityRunner({
    repository: repository.ports.runner,
    executor,
    publish: (detail) => events.push(detail),
    cardsOf: () => cards,
    orderOf: () => [],
    relatedRoundOf: () => 1,
    // 相关抓取轮未结算：物化发生、完成不发生，事件只能来自 running 逐组投影。
    roundSettledOf: () => false,
    warmAdmitted: () => {},
  });
  return { repository, runner, events, pairCalls: () => pairCalls };
}

const card = (workId, qualifiedNew) => ({ workId, pageKey: null, qualifiedNew });
const groupsOf = (events) => events.filter((event) => event.kind === 'similarity-group');

test('684 逐组事件：running 轮首个簇出现恰发一条 similarity-group', async () => {
  const { repository, runner, events } = setup({
    cards: [card(1, 1), card(2, 0)],
    matchOfPair: () => true,
  });
  const roundId = runner.startForSelection([7])[7];
  assert.deepEqual(events.map((event) => event.kind), ['similarity-started'], '开轮只有零组基线');
  assert.equal(events[0].clusterCount, 0);

  await runner.runPending({ artistId: 7 });

  const groups = groupsOf(events);
  assert.equal(groups.length, 1, `首个簇出现必须恰发一条逐组事件，实得 ${JSON.stringify(events)}`);
  const clusters = repository.clusters.listClusters(roundId);
  assert.equal(clusters.length, 1);
  assert.equal(groups[0].artistId, 7);
  assert.equal(groups[0].roundId, roundId);
  assert.equal(groups[0].clusterCount, clusters.length, 'clusterCount 同源＝当前簇集合大小');
  assert.ok(clusters.some((cluster) => cluster.id === groups[0].clusterId), 'clusterId 必须在当前簇集合可解析');
});

test('684 逐组事件：同一投影重复物化不重复发', async () => {
  const { runner, events } = setup({
    cards: [card(1, 1), card(2, 0)],
    matchOfPair: () => true,
  });
  runner.startForSelection([7]);
  await runner.runPending({ artistId: 7 });
  assert.equal(groupsOf(events).length, 1);

  await runner.runPending({ artistId: 7 });
  assert.equal(groupsOf(events).length, 1, '无变化的幂等重入不得重复发事件');
});

test('684 逐组事件：同一次回调多对只发一条', async () => {
  const { runner, events, pairCalls } = setup({
    cards: [card(1, 1), card(2, 0), card(3, 0)],
    matchOfPair: () => true,
  });
  runner.startForSelection([7]);
  await runner.runPending({ artistId: 7 });
  assert.ok(pairCalls() >= 2, '同一次回调必须处理多对');
  assert.equal(groupsOf(events).length, 1, '同一次物化只发一条');
});

test('684 逐组事件：零分组轮只有 started，clusterCount=0 合法', async () => {
  const { runner, events, pairCalls } = setup({
    cards: [card(1, 1), card(2, 0)],
    matchOfPair: () => false,
  });
  runner.startForSelection([7]);
  await runner.runPending({ artistId: 7 });
  assert.ok(pairCalls() >= 1, '零分组轮也必须真实跑过配对');
  assert.deepEqual(groupsOf(events), []);
  assert.equal(events.find((event) => event.kind === 'similarity-started').clusterCount, 0);
});

test('684 逐组事件：clusterCount 取当前簇集合大小，不累加配对或成员', async () => {
  const { repository, runner, events } = setup({
    cards: [card(1, 1), card(2, 0), card(3, 1), card(4, 0)],
    matchOfPair: (left, right) => {
      const pair = new Set([left, right]);
      return (pair.has(1) && pair.has(2)) || (pair.has(3) && pair.has(4));
    },
  });
  const roundId = runner.startForSelection([7])[7];
  await runner.runPending({ artistId: 7 });

  const clusters = repository.clusters.listClusters(roundId);
  assert.equal(clusters.length, 2, '两支独立匹配应形成两个簇');
  assert.deepEqual(clusters.map((cluster) => cluster.members.length).sort(), [2, 2]);
  const groups = groupsOf(events);
  assert.equal(groups.length, 1, '一次物化只发一条');
  assert.equal(groups[0].clusterCount, 2, 'clusterCount 是簇数，不是配对数或成员数');
});
