import test from 'node:test';
import assert from 'node:assert/strict';
import { runBlockedStartup } from './_blocked-startup.mjs';

test('614 startup drains bound artists during slow scan', async t => {
  const f = await runBlockedStartup(t, 'scan');
  assert.deepEqual(f.fetched.map(([, uid]) => uid).sort(), ['101', '102']);
});
