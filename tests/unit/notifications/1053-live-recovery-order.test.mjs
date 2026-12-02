import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCards } from '../../../src/server/notifications/cards.js';

test('1053 recovery facts add a single labelled A09 after A15', () => {
  const facts = {
    loginLapses: [{ platform: 'P', at: 1 }],
    dpyFailures: [{ artistId: 1, platform: 'Y', status: 'failed' }],
  };
  assert.deepEqual(buildCards(facts).map((card) => card.code), ['A02', 'A15']);
  const cards = buildCards({ ...facts, corruptHealth: { status: 'db_corrupt' } });
  assert.deepEqual(cards.map((card) => card.code), ['A02', 'A15', 'A09']);
  assert.ok(cards.at(-1).label);
});
