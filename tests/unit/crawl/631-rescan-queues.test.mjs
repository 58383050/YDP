import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine } from './_crawl-fixture.js';
import { setImmediate as turn } from 'node:timers/promises';

test('631 P rescan in flight does not delay a queued Y rescan or a newly submitted D rescan', async t => {
  const c = setupCrawl(t);
  const hold = Promise.withResolvers();
  const engine = createTestEngine(c, {
    accountsOf: id => [{ platform: ['P','Y','D'][id-1], accountUid:String(id) }],
    async fetchRecords(site) {
      if (site === 'P') await hold.promise;
      return [];
    },
  });
  c.queue.submit(1);
  const y = c.queue.submit(2).entry;
  const first = engine.enqueueRescan();
  await turn();
  const yBeforeWake = c.repository.getRescan(y.id).status;
  const d = c.queue.submit(3).entry;
  const next = engine.enqueueRescan();
  try {
    await turn();
    assert.equal(yBeforeWake, 'done');
    assert.equal(c.repository.getRescan(d.id).status, 'done');
  } finally { hold.resolve(); await Promise.all([first,next]); }
});
