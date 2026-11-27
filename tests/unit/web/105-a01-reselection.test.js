import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimilarityNotifications } from '../../../src/web/shell/similarity-notifications.js';

test('RESELECT 105/1089 始终查看同一画师时，重新勾选立即撤下旧绿底并重读', async () => {
  const reads = [];
  const badges = [];
  const pending = Promise.withResolvers();
  const notices = createSimilarityNotifications({
    readRound: async (artistId) => {
      reads.push(artistId);
      return reads.length === 1
        ? { artistId, roundId: 1, status: 'completed', completedSeq: 1, clusters: [] }
        : pending.promise;
    },
    readCompleted: async () => ({ rounds: [], nextCompletedSeq: 1 }),
    onBadge: (badge) => badges.push(badge),
    onCard() {},
  });
  await notices.refresh([7], 7);
  assert.deepEqual(badges.at(-1), { count: 0, state: 'green' });
  await notices.refresh([], 7);
  assert.deepEqual(badges.at(-1), { count: 0, state: 'empty' });
  const reselected = notices.refresh([7], 7);
  assert.deepEqual(reads, [7, 7]);
  assert.deepEqual(badges.at(-1), { count: 0, state: 'red' });
  pending.resolve({ artistId: 7, roundId: 2, status: 'running', clusters: [] });
  await reselected;
  assert.deepEqual(badges.at(-1), { count: 1, state: 'red' });
});
