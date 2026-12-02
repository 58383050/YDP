import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSimilarityNotifications } from '../../../src/web/shell/similarity-notifications.js';

test('SUP-01 deselection updates the badge immediately and a later completion still updates the card', async () => {
  let status = 'running';
  let badge;
  let card;
  const notifications = createSimilarityNotifications({
    readRound: async () => ({ artistId: 1, roundId: 3, status, clusters: [], residual: 1, reordered: true }),
    readCompleted: async () => ({ rounds: [], nextCompletedSeq: null }),
    onBadge: (value) => { badge = value; },
    onCard: (value) => { card = value; },
  });
  await notifications.refresh([1], null);
  assert.equal(badge.count, 1);
  const refreshed = notifications.refresh([], null);
  assert.equal(badge.count, 0);
  await refreshed;
  status = 'completed';
  await notifications.onEvent({ kind: 'similarity-complete', artistId: 1, roundId: 3 });
  assert.equal(card.solved, true);
  assert.equal(card.reordered, true);
  assert.equal(badge.count, 0);
});
