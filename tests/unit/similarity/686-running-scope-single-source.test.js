// B05 M5 整改 r10-b07（最高要求 3/5）：running 轮的范围选择只有 repository 一处实现。
// 变异守护：runner 若退回「取原始行 + 自己按 status／related_round_id 过滤」，第二条用例变红。
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createSimilarityRunner } from '../../../src/server/similarity/runner.js';

test('686 running 范围查询在仓库内唯一：按画师＋抓取轮／抓取轮／画师各自只返回 running', () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createSimilarityStores(db, { clock: () => 1000 });
  const done = repository.rounds.startRound({ artistId: 7, cards: [], relatedRoundId: 3 }).roundId;
  const otherArtist = repository.rounds.startRound({ artistId: 8, cards: [], relatedRoundId: 3 }).roundId;
  const otherRound = repository.rounds.startRound({ artistId: 7, cards: [], relatedRoundId: 4 }).roundId;
  repository.commit.completeRound({ roundId: done, build: () => [], decide: () => false });

  const ids = (rows) => rows.map((row) => row.id).sort((x, y) => x - y);
  assert.deepEqual(ids(repository.rounds.listRunningRounds({ artistId: 7, crawlRoundId: 3 })), [], '已完成轮不再属于运行范围');
  assert.deepEqual(ids(repository.rounds.listRunningRounds({ crawlRoundId: 3 })), [otherArtist], '抓取轮范围只留该轮 running');
  assert.deepEqual(ids(repository.rounds.listRunningRounds({ artistId: 7 })), [otherRound], '画师范围只留该画师 running');
  assert.deepEqual(ids(repository.rounds.listRunningRounds({})), [otherArtist, otherRound], '无范围＝全部 running');
  assert.equal(repository.rounds.listRunningRounds({ crawlRoundId: 3 })[0].relatedRoundId, 3, '范围行携带相关轮身份');
});

test('686 runPending 两种入口同读 repository.listRunningRounds：不存在第二套过滤', async () => {
  const calls = [];
  const repository = {
    listRunningRounds: (scope) => {
      calls.push(['listRunningRounds', scope]);
      return [{ id: 11, artistId: 7 }, { id: 12, artistId: 7 }];
    },
    listRoundsByArtist: () => {
      throw new Error('runner 不得自行选择 running 范围');
    },
    readRunningRound: ({ roundId }) => {
      calls.push(['readRunningRound', roundId]);
      return null;
    },
  };
  const runner = createSimilarityRunner({
    repository,
    executor: { ensure: async () => {} },
    publish: () => {},
    cardsOf: () => [],
    orderOf: () => [],
    relatedRoundOf: () => null,
    roundSettledOf: () => true,
  });
  await runner.runPending({ artistId: 7, crawlRoundId: 3 });
  assert.deepEqual(calls, [
    ['listRunningRounds', { artistId: 7, crawlRoundId: 3 }],
    ['readRunningRound', 11],
    ['readRunningRound', 12],
  ]);
});
