import assert from 'node:assert/strict';
import test from 'node:test';
import { fixture } from './_queue-fixture.js';

test('orderly exit waits for an active import rather than abandoning its transaction', async () => {
  let finish;
  const { queue, events } = fixture({
    merge: () => new Promise(resolve => { finish = resolve; }),
  });
  queue.confirmImport(queue.prepareImport({ file: 'backup' }));
  queue.drain();
  const stopped = queue.shutdown();
  assert.equal(queue.importStatus().state, 'running');
  finish();
  await stopped;
  assert.equal(queue.importStatus().state, 'done');
  assert.deepEqual(events, ['snapshot', 'complete']);
});
