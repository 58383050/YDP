import assert from 'node:assert/strict';
import test from 'node:test';
import { fixture } from './_queue-fixture.js';

test('a failed preparation preserves the usable request; a successful one replaces it', () => {
  const { queue } = fixture({ plan: ({ file }) => {
    if (file === 'damaged') throw new Error('damaged');
    return { preview: { previewHash: 'current' } };
  } });
  const old = queue.prepareImport({ file: 'first' });
  assert.throws(() => queue.prepareImport({ file: 'damaged' }), /damaged/);
  assert.equal(queue.importStatus().requestId, old.requestId);
  assert.equal(queue.importStatus().file, 'first');
  const next = queue.prepareImport({ file: 'second' });
  assert.notEqual(next.requestId, old.requestId);
  assert.equal(queue.importStatus().file, 'second');
  assert.throws(() => queue.confirmImport(old), { message: 'request_not_found', status: 404 });
});
