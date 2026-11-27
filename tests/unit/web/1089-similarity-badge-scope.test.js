import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimilarityNotifications } from '../../../src/web/shell/similarity-notifications.js';
import { badgeState } from '../../../src/web/shell/similarity-badge.js';

test('1089 与 105 共用判定，勾选切换和后台完成实时重算', async () => {
  const running = { artistId: 2, roundId: 4, status: 'running', clusters: [] };
  const complete = { ...running, status: 'completed' };
  let fact = running;
  const badges = [];
  const notices = createSimilarityNotifications({
    readCompleted: async () => ({ rounds: [], nextCompletedSeq: 0 }),
    readRound: async () => fact,
    onBadge: (badge) => badges.push(badge),
    onCard() {},
  });
  await notices.refresh([2], null);
  assert.deepEqual(badges.at(-1), badgeState([running]));
  await notices.refresh([], null);
  assert.deepEqual(badges.at(-1), badgeState([]));
  await notices.refresh([2], null);
  fact = complete;
  await notices.onEvent({ kind: 'similarity-complete', artistId: 2, roundId: 4 });
  assert.deepEqual(badges.at(-1), badgeState([complete]));
});
