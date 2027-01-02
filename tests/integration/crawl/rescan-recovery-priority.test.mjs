import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine, yRecord } from '../../unit/crawl/_crawl-fixture.js';

test('626/631/637 recovery alone leaves Pixiv free and a wake restores incremental priority', async t => {
  const crawl = setupCrawl(t);
  const { rounds, scheduler, repository, admission, clock, queue } = crawl;
  const roundId = rounds.ensureStartupRound().id;
  const incremental = artistId => scheduler.ensureTask({ roundId, artistId, scope: 'incremental' }).task;
  repository.updateTask(incremental(1).id, { status: 'failed_retryable', failCount: 5 });
  const { workId } = admission.admitSourceRecord(yRecord(601), { now: clock() });
  repository.recordWork({ roundId, source: 'Y', workId, artistId: 1, releaseState: 'gate_pending', now: clock() });

  const hold = Promise.withResolvers();
  const visits = [];
  let recovering = false;
  const engine = createTestEngine(crawl, {
    pixivCapacity: () => 1,
    accountsOf: id => [{ platform: id === 1 ? 'Y' : 'P', accountUid: String(id) }],
    async fetchRecords(site, uid) {
      visits.push([site, uid]);
      return [];
    },
    pairs: {
      findRecord: () => null,
      async cover() {
        recovering = true;
        await hold.promise;
        return { ok: true };
      },
      similarity: async () => ({ ok: true }),
    },
  });
  const running = engine.runTasks();
  let sweep;
  try {
    await t.waitFor(() => assert.ok(recovering));
    // Queue without a scheduler wake while the cover is still outstanding.
    const pending = incremental(2);
    const first = queue.submit(3).entry;
    sweep = engine.enqueueRescan();
    await t.waitFor(() => assert.equal(repository.getRescan(first.id).status, 'done'));
    await sweep;
    assert.equal(repository.getTask(pending.id).status, 'queued');
    assert.deepEqual(visits, [['P', '3']]);

    const second = queue.submit(4).entry;
    engine.runTasks();
    sweep = engine.enqueueRescan();
    await t.waitFor(() => assert.equal(repository.getRescan(second.id).status, 'done'));
    assert.deepEqual(visits, [['P', '3'], ['P', '2'], ['P', '4']]);
  } finally {
    hold.resolve();
    await Promise.all([running, sweep]);
  }
});
