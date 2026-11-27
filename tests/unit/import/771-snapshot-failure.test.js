import assert from 'node:assert/strict';
import test from 'node:test';
import { fixture } from './_queue-fixture.js';

test('snapshot failure prevents merge and exposes failed status', async () => {
  const { queue, events } = fixture({ snapshot: () => { throw new Error('read-only'); } });
  queue.confirmImport(queue.prepareImport({ file: 'backup' }));
  await queue.drain();
  assert.equal(queue.importStatus().state, 'failed');
  assert.equal(queue.importStatus().error, 'import_snapshot_failed');
  assert.deepEqual(events, ['resume']);
});
