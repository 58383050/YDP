import assert from 'node:assert/strict';
import test from 'node:test';
import { fixture } from './_queue-fixture.js';

test('cancels queued work without writing and rejects cancellation during execution', async () => {
  let release;
  const hold = new Promise(resolve => { release = resolve; });
  const { queue, events } = fixture({ merge: () => hold });
  let request = queue.prepareImport({ file: 'backup' });
  queue.confirmImport(request);
  queue.cancelImport(request);
  await queue.drain();
  assert.equal(queue.importStatus().state, 'cancelled');
  assert.deepEqual(events, ['resume']);
  request = queue.prepareImport({ file: 'backup' });
  queue.confirmImport(request);
  const running = queue.drain();
  assert.throws(() => queue.cancelImport(request), { message: 'import_running', status: 409 });
  release();
  await running;
});
