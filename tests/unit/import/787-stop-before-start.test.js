import assert from 'node:assert/strict';
import test from 'node:test';
import { fixture } from './_queue-fixture.js';

test('shutdown cancels prepared but unconfirmed work', async () => {
  const { queue, events } = fixture();
  const request = queue.prepareImport({ file: 'backup' });
  await queue.shutdown();
  assert.equal(queue.importStatus().state, 'cancelled');
  assert.throws(() => queue.confirmImport(request), { status: 409 });
  await queue.drain();
  assert.deepEqual(events, []);
});
