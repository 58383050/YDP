import test from 'node:test';
import assert from 'node:assert/strict';
import { createTaskDrain, pendingGroups } from '../../../src/server/crawl/task-drain.js';

test('615 resume skips only exhausted UIDs within a shared site', () => {
  const accounts = ['a', 'b'].map(accountUid => ({ platform: 'D', accountUid }));
  const remaining = pendingGroups(accounts, { facts: { 'D:a': { exhausted: true } } });
  assert.deepEqual(remaining.get('D'), [1]);
});

test('615 higher priority uses free capacity and duplicate artists never overlap', async () => {
  const task = (id, artist_id, tier) => ({ id, artist_id, tier, scope: 'full_history' });
  const queued = [task(23, 444, 3)];
  const starts = [];
  const release = Promise.withResolvers();
  const run = createTaskDrain({
    waitingForPort: new Set(), publishing: { promoteSettledArtists() {} }, isImportPending: () => false,
    repository: { listTasksByStatus: () => [] }, accountsOf: () => [{ platform: 'Y' }],
    scheduler: { claimNext(eligible) {
      const index = queued.findIndex(row => eligible(row, row.tier));
      return index < 0 ? null : queued.splice(index, 1)[0];
    } },
    async executeTask(row) {
      starts.push(row.id);
      if (row.id === 23) {
        queued.push(task(112, 65, 2), task(698, 444, 3));
        await release.promise;
      }
    },
  });
  const drain = run();
  await new Promise(setImmediate);
  await new Promise(setImmediate);
  const during = [...starts];
  release.resolve();
  await drain;
  assert.deepEqual(during, [23, 112]);
  assert.deepEqual(starts, [23, 112, 698]);
});
