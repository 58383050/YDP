import assert from 'node:assert/strict';
import test from 'node:test';
import { fixture } from './_queue-fixture.js';

test('shutdown cancels queued work; a new session starts idle', async () => {
  const { queue, events } = fixture({ isBusy: () => true });
  queue.confirmImport(queue.prepareImport({ file: 'backup' }));
  await queue.shutdown();
  await queue.drain();
  assert.equal(queue.importStatus().state, 'cancelled');
  assert.deepEqual(events, []);
  assert.deepEqual(fixture().queue.importStatus(), { state: 'idle' });
});
