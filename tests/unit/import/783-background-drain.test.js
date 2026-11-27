import assert from 'node:assert/strict';
import test from 'node:test';
import { fixture } from './_queue-fixture.js';

test('waits for every running source and starts once drained', async () => {
  const busy = new Set(['crawl', 'download', 'cover', 'similarity']);
  const { queue, events } = fixture({ isBusy: () => busy.size > 0 });
  const { requestId } = queue.prepareImport({ file: 'backup' });
  queue.confirmImport({ requestId });
  assert.equal(queue.importStatus().state, 'queued');
  for (const source of busy) {
    assert.deepEqual(events, []);
    busy.delete(source);
    await queue.drain();
  }
  assert.equal(queue.importStatus().state, 'done');
  assert.deepEqual(events, ['snapshot', 'merge', 'complete', 'resume']);
});
