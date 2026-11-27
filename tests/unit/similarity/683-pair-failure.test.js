// B05 M5 整改 r46（一审 r38 FAIL-1）：确定性终点（封面不可得）的失败落账是 SIM/EXEC 的唯一写点，
// 必须在真实迁移库上可写、可读回；比对抛错属在途错误，不落账、原样重抛。本文件是这条路径的
// 唯一定向用例（seq 683 执行段）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createPairExecutor } from '../../../src/server/similarity/executor.js';
import { metricsOfPair } from '../../../src/server/similarity/comparator.js';

const CARDS = [
  { workId: 1, pageKey: null, qualifiedNew: 1 },
  { workId: 2, pageKey: null, qualifiedNew: 0 },
];
const PAIR = { workId: 1, pageKey: null, peerWorkId: 2, peerPageKey: null };

function setup({ coverState = 'ready', metricsImpl = null, metricsError = null } = {}) {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const stores = createSimilarityStores(db, { clock: () => 1000 });
  const executor = createPairExecutor({
    repository: stores.ports.executor,
    metricsOfPair: metricsImpl ?? (async () => {
      if (metricsError) throw metricsError;
      return {};
    }),
    comparePair: () => 'match',
    factsOf: async (pair) => [
      { workId: pair.workId, pageKey: pair.pageKey, cover: Buffer.alloc(8), coverState },
      { workId: pair.peerWorkId, pageKey: pair.peerPageKey, cover: Buffer.alloc(8), coverState },
    ],
  });
  const round = stores.rounds.startRound({ artistId: 7, cards: CARDS, relatedRoundId: null });
  return { db, stores, executor, roundId: round.roundId };
}

async function settleOf(promise) {
  return promise.then(
    (value) => ({ value }),
    (error) => ({ error }),
  );
}

test('683 cover_unavailable 终点：失败行落库（state failed／origin new／reason）并能读回', async () => {
  const { db, stores, executor, roundId } = setup({ coverState: 'unavailable' });

  const { error } = await settleOf(
    executor.ensure(PAIR, { artistId: 7, roundId }),
  );
  assert.equal(error?.code, 'cover_unavailable', `实际抛出：${error?.message}`);

  const rows = stores.pairs.listPairFacts(roundId);
  assert.equal(rows.length, 1, '失败事实必须是当前轮唯一的页对行');
  assert.equal(rows[0].pairState, 'failed');
  assert.equal(rows[0].pairOrigin, 'new');
  assert.equal(rows[0].pairResult, null);
  assert.equal(rows[0].reason, 'cover_unavailable', '生产读面必须带回 reason（失败可查回）');

  const stored = db.prepare('SELECT reason FROM similarity_pair WHERE work_id = 1 AND peer_work_id = 2').get();
  assert.equal(stored?.reason, 'cover_unavailable');
  assert.equal(stores.pairs.getCompletedPairFact(PAIR), null, 'failed 行不算 completed 命中');
});

test('683 解码失败属在途错误：不落页对事实、原错误原样重抛', async () => {
  const { stores, executor, roundId } = setup({ metricsImpl: metricsOfPair });

  const { error } = await settleOf(
    executor.ensure(PAIR, { artistId: 7, roundId, origin: 'admission' }),
  );
  assert.ok(error, '解码失败必须上抛，不得被吞掉');
  assert.deepEqual(stores.pairs.listPairFacts(roundId), [], '在途错误不落账（executor.js:1—2 语义）');
});

test('683 cover_pending：在途不落事实、不改写旧行', async () => {
  const { stores, executor, roundId } = setup({ coverState: 'pending' });

  const { error } = await settleOf(executor.ensure(PAIR, { artistId: 7, roundId }));
  assert.equal(error?.code, 'cover_pending');
  assert.deepEqual(stores.pairs.listPairFacts(roundId), []);
});

test('683 失败行不阻塞重试：同键成功后退回 completed', async () => {
  const { stores, executor, roundId } = setup({ coverState: 'unavailable' });
  await settleOf(executor.ensure(PAIR, { artistId: 7, roundId }));

  const readyExecutor = createPairExecutor({
    repository: stores.ports.executor,
    metricsOfPair: async () => ({}),
    comparePair: () => 'no_match',
    factsOf: async (pair) => [
      { workId: pair.workId, pageKey: pair.pageKey, cover: Buffer.alloc(8), coverState: 'ready' },
      { workId: pair.peerWorkId, pageKey: pair.peerPageKey, cover: Buffer.alloc(8), coverState: 'ready' },
    ],
  });
  const fact = await readyExecutor.ensure(PAIR, { artistId: 7, roundId });
  assert.equal(fact.pairState, 'completed');
  assert.equal(fact.pairResult, 'no_match');

  const rows = stores.pairs.listPairFacts(roundId);
  assert.equal(rows.length, 1, '同键只保留一份事实');
  assert.equal(rows[0].pairState, 'completed');
});
