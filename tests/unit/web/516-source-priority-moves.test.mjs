import assert from 'node:assert/strict';
import { test } from 'node:test';
import { movePriority } from '../../../src/web/shell/settings-extension/source-priority-model.js';

test('516 only an accepted new source can move and every insertion preserves the fixed sequence', () => {
  const order = ['P', 'Y', 'D', 'X', 'Z'];
  const movable = ['X'];
  assert.deepEqual(movePriority(order, movable, 'X', 0), ['X', 'P', 'Y', 'D', 'Z']);
  assert.deepEqual(movePriority(order, movable, 'X', 4), ['P', 'Y', 'D', 'Z', 'X']);
  assert.equal(movePriority(order, movable, 'P', 1), null);
  assert.equal(movePriority(order, movable, 'Z', 1), null);
  assert.equal(movePriority(order, movable, 'X', -1), null);
  assert.deepEqual(order, ['P', 'Y', 'D', 'X', 'Z']);
});
