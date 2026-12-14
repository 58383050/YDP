import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchNotifications } from '../../../src/web/shell/notification-api.js';
import { readOpenItems } from '../../../src/web/artist-panel/open-items-api.js';

test('209 未响应的本地读取有独立截止时间，不伪造空集合', async t => {
  const signals = [];
  t.mock.method(globalThis, 'fetch', async (_, options) => {
    signals.push(options?.signal);
    throw new Error('offline');
  });
  await assert.rejects(readOpenItems(), /offline/);
  await assert.rejects(fetchNotifications(), /offline/);
  assert.ok(signals.every(signal => signal instanceof AbortSignal));
  assert.notEqual(signals[0], signals[1]);
});
