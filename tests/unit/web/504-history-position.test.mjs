import assert from 'node:assert/strict';
import { test } from 'node:test';
import { positionOnPop, stampHistoryEntry } from '../../../src/web/shell/settings-extension/history-position.js';

test('504 only a traversal between same-address entries moves the content position', () => {
  assert.equal(positionOnPop({ position: 1 }, '#/review', '#/review', 2), 1);
  assert.equal(positionOnPop({ position: 0 }, '#/misc-search', '#/review', 2), 2);
  assert.equal(positionOnPop(null, '#/review', '#/review', 2), 2);
});

test('504 a new history entry is numbered once and an existing entry keeps its number', () => {
  const history = {
    state: { kept: true },
    replaceState(state) { this.state = state; },
  };
  assert.equal(stampHistoryEntry(history, 3), 3);
  assert.deepEqual(history.state, { kept: true, position: 3 });
  assert.equal(stampHistoryEntry(history, 9), 3);
});
