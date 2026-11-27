import assert from 'node:assert/strict';
import test from 'node:test';
import { fixture } from './_queue-fixture.js';

test('a changed main database invalidates the old preview without starting writes', () => {
  let hash = 'current';
  const { queue, events } = fixture({ hash: () => hash });
  const request = queue.prepareImport({ file: 'backup' });
  hash = 'changed';
  assert.throws(() => queue.confirmImport(request), { message: 'preview_stale', status: 409 });
  assert.throws(() => queue.confirmImport(request), { message: 'request_not_found', status: 404 });
  assert.deepEqual(events, []);
});

test('a queued preview that changed while workers drained never creates a snapshot', async () => {
  let hash = 'current';
  let busy = true;
  const { queue, events } = fixture({ hash: () => hash, isBusy: () => busy });
  const request = queue.prepareImport({ file: 'backup' });
  queue.confirmImport(request);
  await queue.drain();
  assert.equal(queue.importStatus().state, 'queued');
  hash = 'changed';
  busy = false;
  await queue.drain();
  assert.deepEqual(queue.importStatus(), { requestId: request.requestId, state: 'failed', error: 'preview_stale' });
  assert.deepEqual(events, ['resume']);
  assert.equal(queue.isImportPending(), false);
  assert.throws(() => queue.confirmImport(request), { message: 'request_not_found', status: 404 });
});
