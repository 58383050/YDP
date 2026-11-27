import assert from 'node:assert/strict';
import test from 'node:test';
import { fixture } from './_queue-fixture.js';

test('a failed write is reported and a replacement process never replays it', async () => {
  let writes = 0;
  const { queue } = fixture({ merge: () => { writes++; throw new Error('disk full'); } });
  queue.confirmImport(queue.prepareImport({ file: 'backup' }));
  await queue.drain();
  assert.equal(queue.importStatus().state, 'failed');
  assert.equal(queue.importStatus().error, 'import_write_failed');
  await queue.shutdown();
  const replacement = fixture().queue;
  await replacement.drain();
  assert.deepEqual(replacement.importStatus(), { state: 'idle' });
  assert.equal(writes, 1);
});
