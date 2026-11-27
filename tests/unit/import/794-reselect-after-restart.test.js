import assert from 'node:assert/strict';
import test from 'node:test';
import { fixture } from './_queue-fixture.js';

test('the old confirmed ID fails and the new process requires a fresh preview', async () => {
  const old = fixture().queue;
  const request = old.prepareImport({ file: 'backup' });
  old.confirmImport(request);
  await old.shutdown();
  const { queue, events } = fixture();
  assert.throws(() => queue.confirmImport(request), { status: 404 });
  const fresh = queue.prepareImport({ file: 'backup' });
  assert.notEqual(fresh.requestId, request.requestId);
  await queue.drain();
  assert.deepEqual(events, []);
  queue.confirmImport(fresh);
  await queue.drain();
  assert.equal(queue.importStatus().state, 'done');
});
