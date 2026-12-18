import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createSimilarityNotifications } from '../../../src/web/shell/similarity-notifications.js';

test('105 D004 冷启动发现早于已完成轮的全部活动轮，逐轮完成后才绿', async (t) => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  migrate(db);
  const { rounds, view } = createSimilarityStores(db);
  const start = (artistId, relatedRoundId) => rounds.startRound({ artistId, relatedRoundId, cards: [] }).roundId;
  const a = start(7, 1);
  const b = start(7, 2);
  rounds.markCompleted({ roundId: start(7, 3) });
  start(8, 4);
  const badges = [];
  const notifications = createSimilarityNotifications({
    readRound: async (artistId, roundId) => roundId == null
      ? view.getLatestRound(artistId) : view.getRoundById({ artistId, roundId }),
    readCompleted: async (id, afterCompletedSeq) => view.listCompletedRoundsAfter(id, { afterCompletedSeq, limit: 20 }),
    onCard() {},
    onBadge: (badge) => badges.push(badge),
  });
  await notifications.refresh([7], null, { reset: true });
  assert.deepEqual(badges.at(-1), { count: 2, state: 'red' });
  assert.equal(badges.some(b => b.state === 'green'), false);
  for (const roundId of [a, b]) {
    rounds.markCompleted({ roundId });
    await notifications.onEvent({ artistId: 7, roundId });
    assert.deepEqual(badges.at(-1), roundId === a ? { count: 1, state: 'red' } : { count: 0, state: 'green' });
  }
  assert.equal(view.getLatestRound(7).residual, false);
  await notifications.refresh([], null);
  assert.equal(badges.at(-1).state, 'empty');
});
