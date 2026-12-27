import test from 'node:test';
import assert from 'node:assert/strict';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { ajax, qualifyAll } from './port-pool-helpers.js';

test('92 line retry prefers a ready exit to an alternate still inside the start interval', async () => {
  const pool = createPortPool();
  qualifyAll(pool);
  const task = ajax({ batchCount: 101 });
  const held = await pool.acquire(task, { onlyPort: 7912 }).wait;
  const result = pool.switchPort({ task, port: 7911, outcome: 'timeout', tried: [7911], accountUid: 'u1' });
  held.release({ ok: true });
  assert.equal(result.next, 7913);
});
