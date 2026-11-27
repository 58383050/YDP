import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimilarityNotifications } from '../../../src/web/shell/similarity-notifications.js';

test('1054 新运行从单画师 GET 重建活跃 A01，不恢复完成历史或采纳旧运行的迟到响应', async () => {
  const running = { artistId: 6, roundId: 9, status: 'running', clusters: [] };
  const completed = { ...running, artistId: 7, roundId: 8, status: 'completed' };
  const late = Promise.withResolvers();
  const cards = [];
  const notices = createSimilarityNotifications({
    readCompleted: async () => ({ rounds: [], nextCompletedSeq: 0 }),
    readRound: async (artistId, roundId) => roundId === 8 ? late.promise : artistId === 6 ? running : completed,
    onCard: (card) => cards.push(card),
    onBadge() {},
  });
  const pending = notices.onEvent({ kind: 'similarity-complete', artistId: 7, roundId: 8 });
  await notices.refresh([6, 7], null, { reset: true });
  late.resolve(completed);
  await pending;
  assert.deepEqual(cards.map(({ key, solved }) => [key, solved]), [['A01:6', false]]);
});

test('RESET_KNOWN_ACTIVE 1054 重启重核较早轮的确切 ID，较新已完成轮不产生绿底或完成卡', async () => {
  const active = { artistId: 9, roundId: 5, status: 'running', clusters: [] };
  const done = { ...active, roundId: 6, status: 'completed', completedSeq: 2 };
  const reads = [];
  const cards = [];
  const badges = [];
  const notices = createSimilarityNotifications({
    readRound: async (artistId, roundId) => {
      reads.push([artistId, roundId]);
      return roundId === 5 ? active : done;
    },
    readCompleted: async () => ({ rounds: [], nextCompletedSeq: 2 }),
    onCard: (card) => cards.push(card),
    onBadge: (badge) => badges.push(badge),
  });
  await notices.onEvent({ kind: 'similarity-started', artistId: 9, roundId: 5 });
  await notices.onEvent({ kind: 'similarity-complete', artistId: 9, roundId: 6 });
  reads.length = 0;
  cards.length = 0;
  badges.length = 0;
  await notices.refresh([9], null, { reset: true });
  assert.ok(reads.some(([artistId, roundId]) => artistId === 9 && roundId === 5));
  assert.deepEqual(cards.map(({ key, state }) => [key, state]), [['A01:9', 'running']]);
  assert.equal(badges.some(({ state }) => state === 'green'), false);
  assert.deepEqual(badges.at(-1), { count: 1, state: 'red' });
});

test('F04_REBUILD_RETRY 重建精确 GET 两次失败后仍继续重核原活动轮', async () => {
  const active = { artistId: 9, roundId: 3, status: 'running', clusters: [] };
  const done = { ...active, roundId: 4, status: 'completed', completedSeq: 2 };
  const precise = [];
  const badges = [];
  let failures = 0;
  const notices = createSimilarityNotifications({
    readRound: async (_artistId, roundId) => {
      if (roundId == null) return done;
      precise.push(roundId);
      if (failures > 0) {
        failures -= 1;
        throw Object.assign(new Error('temporary failure'), { status: 503 });
      }
      return active;
    },
    readCompleted: async () => ({ rounds: [], nextCompletedSeq: 2 }),
    onCard() {},
    onBadge: (badge) => badges.push(badge),
  });
  await notices.onEvent({ kind: 'similarity-started', artistId: 9, roundId: 3 });
  failures = 2;
  await notices.refresh([9], null, { reset: true });
  assert.deepEqual(badges.at(-1), { count: 0, state: 'red' });
  await notices.onEvent({ kind: 'reconnect' });
  assert.deepEqual(badges.at(-1), { count: 0, state: 'red' });
  await notices.onEvent({ kind: 'reconnect' });
  assert.deepEqual(precise, [3, 3, 3, 3]);
  assert.deepEqual(badges.at(-1), { count: 1, state: 'red' });
});
