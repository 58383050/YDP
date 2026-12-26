import test from 'node:test';
import assert from 'node:assert/strict';
import { createTaskDrain } from '../../../src/server/crawl/task-drain.js';

test('615 one synchronous claim reads each artist and site capacity only once', async () => {
  let credentials = 0;
  let lookups = 0;
  const drain = createTaskDrain({
    waitingForPort: new Set(), publishing: { promoteSettledArtists() {} }, isImportPending: () => false,
    siteCapacity() { credentials++; return 0; },
    accountsOf() { lookups++; return [{ platform: 'D', accountUid: '1' }]; },
    repository: { listTasksByStatus: () => [] },
    scheduler: { claimNext(eligible) {
      for (let id = 1; id <= 2000; id++) assert.equal(eligible({ id, artist_id: id % 10 }, 1), false);
    } },
  });
  await drain();
  assert.equal(credentials, 1);
  assert.equal(lookups, 10);
});
