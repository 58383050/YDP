import assert from 'node:assert/strict';
import test from 'node:test';
import { fixture } from './_queue-fixture.js';

test('a single confirmed request produces one merge and one completion', async () => {
  const { queue, events } = fixture();
  const request = queue.prepareImport({ file: 'backup' });
  queue.confirmImport(request);
  assert.throws(() => queue.prepareImport({ file: 'next' }), { message: 'already_running' });
  await Promise.all([queue.drain(), queue.drain()]);
  assert.deepEqual(events, ['snapshot', 'merge', 'complete', 'resume']);
});
