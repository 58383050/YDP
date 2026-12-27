import test from 'node:test';
import assert from 'node:assert/strict';
import { contentKeyOfBytes, scanContentKey } from '../../../src/server/library/content-key.js';

test('574 large original yields during hashing without changing byte identity', async () => {
  const bytes = Buffer.alloc(8 * 1024 * 1024 + 1, 17);
  let tick = false;
  setImmediate(() => { tick = true; });
  const key = await scanContentKey(bytes);
  assert.equal(tick, true);
  assert.equal(key, contentKeyOfBytes(bytes));
});
