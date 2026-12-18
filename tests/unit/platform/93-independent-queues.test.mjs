import test from 'node:test';
import assert from 'node:assert/strict';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { FULL, ajax, image } from './port-pool-helpers.js';
import { LIMITS } from '../../../src/server/platform/limits.js';

test('93 saturated Ajax waits for a grant while image work proceeds', async () => {
  const pool = createPortPool();
  pool.setQualification(7911, FULL);
  const slots = await Promise.all(Array.from({ length: 3 }, () => pool.acquire(ajax()).wait));
  const events = [];
  const pending = pool.run(ajax(), async () => { events.push('ajax'); return { ok: true }; });
  await pool.run(image(), async () => { events.push('image'); return { ok: true }; });
  assert.deepEqual(events, ['image']);
  for (const slot of slots) slot.release();
  assert.equal((await pending).ok, true);
  assert.deepEqual(events, ['image', 'ajax']);
});

test('93 slow Ajax resumes at interval without an external wake', async t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 100000 });
  const pool = createPortPool({ now: () => Date.now() });
  pool.setQualification(7911, FULL);
  const task = ajax({batchCount: 101});
  (await pool.acquire(task).wait).release();
  const calls = [];
  const pending = pool.run(task, async () => { calls.push(Date.now()); return { ok: true }; });
  t.mock.timers.tick(LIMITS.AJAX_SLOW_BATCH_MIN_INTERVAL_MS - 1);
  await Promise.resolve();
  assert.deepEqual(calls, []);
  t.mock.timers.tick(1);
  assert.equal((await pending).ok, true);
  assert.deepEqual(calls, [100000 + LIMITS.AJAX_SLOW_BATCH_MIN_INTERVAL_MS]);
});
