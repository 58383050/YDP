import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimilarityNotifications } from '../../../src/web/shell/similarity-notifications.js';
import { applyCards } from '../../../src/web/shell/notification-model.js';
import { buildCards } from '../../../src/server/notifications/cards.js';
import { notificationRank, zoneOf } from '../../../src/server/notifications/zone-registry.js';

test('1053 A01 实况卡插入既有重要区位次，服务器重取保留 A01，缺卡无空位', async () => {
  const cards = buildCards({ loginLapses: [{ platform: 'P' }], dpyFailures: [{ artistId: 2, platform: 'Y' }] });
  const visibleKeys = [];
  let model = applyCards({ units: [] }, cards, { visibleKeys });
  assert.deepEqual(model.units.map(({ key }) => key), ['A02', 'A15']);
  const recovery = { key: 'A09:db', code: 'A09', zone: zoneOf('A09'), rank: notificationRank('A09') };
  const notices = createSimilarityNotifications({
    readCompleted: async () => ({ rounds: [], nextCompletedSeq: 0 }),
    readRound: async (artistId, roundId) => ({ artistId, roundId, status: 'running', clusters: [] }),
    onBadge() {},
    onCard(card) {
      model = applyCards(model, [card], { visibleKeys, ownsEntry: (entry) => entry.key === card.key });
    },
  });
  await notices.onEvent({ kind: 'similarity-started', artistId: 3, roundId: 71 });
  model = applyCards(model, [...cards, recovery], { visibleKeys, ownsEntry: (entry) => entry.code !== 'A01' });
  assert.deepEqual(model.units.map(({ key }) => key), ['A02', 'A01', 'A15', 'A09']);
  assert.equal(model.units[1].entries[0].solved, false);
});
