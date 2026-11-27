import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimilarityNotifications } from '../../../src/web/shell/similarity-notifications.js';
import { applyCards, clearSolved } from '../../../src/web/shell/notification-model.js';

const fact = (roundId, completedSeq, status = 'completed') => ({
  artistId: 8, roundId, completedSeq, status, reordered: true, clusters: [],
});

test('RECONNECT 810/1043 离页补取同运行完成，抑制启动历史，清理后重复事件不出卡', async () => {
  const historical = fact(1, 9);
  const newer = fact(2, 10);
  const cursors = [];
  let latest = historical;
  let model = { units: [] };
  const notices = createSimilarityNotifications({
    readRound: async () => latest,
    readCompleted: async (_artistId, after) => {
      cursors.push(after);
      return after === 9
        ? { rounds: [newer], nextCompletedSeq: 10 }
        : { rounds: [], nextCompletedSeq: after ?? 9 };
    },
    onBadge() {},
    onCard(card) {
      model = applyCards(model, [card], { visibleKeys: [], ownsEntry: (entry) => entry.key === card.key });
    },
  });
  await notices.refresh([8], 8);
  assert.equal(model.units.length, 0);
  await notices.refresh([], null);
  latest = newer;
  await notices.onEvent({ kind: 'reconnect' });
  assert.deepEqual(cursors, [null, 9, 10]);
  assert.deepEqual(model.units.flatMap(({ entries }) => entries.map(({ key, solved }) => [key, solved])), [['A01:8', true]]);
  model = clearSolved(model, 'all');
  await notices.onEvent({ kind: 'reconnect' });
  await notices.onEvent({ kind: 'similarity-complete', artistId: 8, roundId: 2 });
  assert.equal(model.units.length, 0);
});

test('RECONNECT 补取按完成序读取，最新开轮仍在运行时恢复原位条目', async () => {
  let latest = fact(1, 9);
  const cards = [];
  const cursors = [];
  const notices = createSimilarityNotifications({
    readRound: async () => latest,
    readCompleted: async (_id, after) => {
      cursors.push(after);
      return after === 9
        ? { rounds: [fact(2, 10)], nextCompletedSeq: 10 }
        : { rounds: [], nextCompletedSeq: after ?? 9 };
    },
    onBadge() {},
    onCard: (card) => cards.push(card),
  });
  await notices.refresh([8], null);
  latest = fact(3, null, 'running');
  await notices.onEvent({ kind: 'reconnect' });
  assert.deepEqual(cursors, [null, 9, 10]);
  assert.equal(cards.at(-1).state, 'running');
  latest = fact(3, 11);
  await notices.onEvent({ kind: 'similarity-complete', artistId: 8, roundId: 3 });
  assert.equal(cards.at(-1).key, 'A01:8');
  assert.equal(cards.at(-1).solved, true);
});

test('F02_BASELINE_RETRY 首次分页失败后从已核实的历史完成序补取', async () => {
  let latest = fact(1, 9);
  const cursors = [];
  const cards = [];
  const notices = createSimilarityNotifications({
    readRound: async () => latest,
    readCompleted: async (_id, after) => {
      cursors.push(after);
      if (cursors.length === 1) throw Error('temporary failure');
      if (after == null) return { rounds: [], nextCompletedSeq: latest.completedSeq };
      return after < latest.completedSeq
        ? { rounds: [latest], nextCompletedSeq: latest.completedSeq }
        : { rounds: [], nextCompletedSeq: after };
    },
    onBadge() {},
    onCard: (card) => cards.push(card),
  });
  await notices.refresh([8], null);
  assert.deepEqual(cards, []);
  latest = fact(2, 10);
  await notices.onEvent({ kind: 'reconnect' });
  await notices.onEvent({ kind: 'reconnect' });
  assert.deepEqual(cursors, [null, 9, 10, 10]);
  assert.deepEqual(cards.map(({ key, state }) => [key, state]), [['A01:8', 'completed']]);
});
