import assert from 'node:assert/strict';
import test from 'node:test';
import { fixture } from './_queue-fixture.js';
import { createEngine } from '../../../src/server/crawl/engine.js';
import { createSimilarityDrive } from '../../../src/server/similarity/drive.js';

test('only confirmed work gates background admission', async () => {
  const { queue } = fixture();
  const { requestId } = queue.prepareImport({ file: 'backup' });
  assert.equal(queue.isImportPending(), false);
  queue.confirmImport({ requestId });
  assert.equal(queue.isImportPending(), true);
  await queue.drain();
  assert.equal(queue.isImportPending(), false);
});

test('crawl and rescan stop before claim and leave failed work in its existing state', async () => {
  let pending = true;
  const calls = [];
  const engine = createEngine({
    isImportPending: () => pending,
    scheduler: { claimNext: () => { calls.push('increment'); return null; } },
    repository: {
      listTasksByStatus: () => { calls.push('increment-retry'); return []; },
      countActiveIncrementalTasks: () => 0,
      claimNextRescan: () => { calls.push('rescan'); return null; },
      promoteFailedRescan: () => { calls.push('rescan-retry'); return null; },
    },
  });
  await engine.runTasks();
  await engine.enqueueRescan();
  assert.deepEqual(calls, []);
  pending = false;
  await engine.runTasks();
  await engine.enqueueRescan();
  assert.deepEqual(calls, ['increment', 'increment-retry', 'rescan', 'rescan-retry']);
});

test('a similarity page entry during import is serviced on the first resume', () => {
  let pending = true;
  const calls = [];
  const drive = createSimilarityDrive({
    isImportPending: () => pending,
    listSelection: () => [42],
    runner: {
      startForSelection: ids => calls.push(['start', ids]),
      runPending: async ({ artistId }) => calls.push(['run', artistId]),
      resume: () => calls.push(['resume']),
    },
  });
  drive.onEntry();
  assert.deepEqual(calls, []);
  pending = false;
  drive.resume();
  assert.deepEqual(calls, [['start', [42]], ['run', 42], ['resume']]);
});
