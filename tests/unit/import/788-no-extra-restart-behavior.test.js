import assert from 'node:assert/strict';
import test from 'node:test';
import { fixture } from './_queue-fixture.js';

test('a restarted process has no request to cancel or confirm', () => {
  const old = fixture().queue;
  const next = fixture().queue;
  const request = old.prepareImport({ file: 'backup' });
  assert.throws(() => next.confirmImport(request), { status: 404 });
  assert.throws(() => next.cancelImport(request), { status: 404 });
  assert.deepEqual(next.importStatus(), { state: 'idle' });
});
