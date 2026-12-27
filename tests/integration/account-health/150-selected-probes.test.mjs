import test from 'node:test';
import assert from 'node:assert/strict';
import { createProbeScheduler } from '../../../src/server/account-health/scheduler.js';

test('150 selected due probes lead the site queue', async () => {
  const seen = [];
  const scheduler = createProbeScheduler({ listSelection: () => [3],
    accountsOf: () => [1, 2, 3].map(id => ({ id, artist_id: id, platform: 'P' })),
    repo: { getRecord: () => ({ state: 'disabled', plan: { nextDueAt: 1, stage: 1 } }) },
    runner: { runProbe({ accountId }) { seen.push(accountId); return { record: { plan: {} } }; } },
  });
  await scheduler.runDue({ nowMs: 1 });
  assert.deepEqual(seen, [3, 1, 2]);
});
