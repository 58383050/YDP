import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { LIMITS } from '../../../src/server/platform/limits.js';
import { FULL, image } from '../../unit/platform/port-pool-helpers.js';

export async function imageWindow() {
  let now = 100000;
  const pool = createPortPool({ now: () => now });
  const port = LIMITS.PORT_CANDIDATES[0];
  pool.setQualification(port, FULL);
  const initial = await pool.acquire(image({ batch: true })).wait;
  const metadata = createPortPool();
  metadata.setQualification(port, FULL);
  function acquire(task) {
    if (task.kind === 'ajax') return metadata.acquire(task);
    return pool.acquire(task);
  }
  function advance(ms = LIMITS.IMAGE_LARGE_BATCH_MIN_INTERVAL_MS) {
    now += ms;
    pool.setQualification(port, FULL);
  }
  return { pool, acquire, advance, initial, elapse(ms) { now += ms; } };
}
