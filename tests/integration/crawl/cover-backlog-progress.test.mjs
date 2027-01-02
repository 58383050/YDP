import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { setupCrawl, createTestEngine, yRecord } from '../../unit/crawl/_crawl-fixture.js';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';
import { createCoverConnection } from '../../../src/server/cover/similarity-provider.js';
import { createCrawlEngineWiring } from '../../../src/server/wiring/crawl-engine.js';

test('637 queued covers leave catalog capacity free and resume pairing after delivery', async t => {
  const { db, repository, rounds, scheduler, queue, clock } = setupCrawl(t);
  const connection = createCoverConnection();
  const hold = Promise.withResolvers();
  const started = Promise.withResolvers();
  const cached = new Map();
  const png = await sharp({ create: { width: 40, height: 40, channels: 3, background: '#268' } }).png().toBuffer();
  const visits = [];
  const { engine, onCoverReady } = createCrawlEngineWiring({
    db, crawlRepo: repository, crawlRounds: rounds, crawlScheduler: scheduler, crawlQueue: queue, clock,
    accountsOf: id => [{ platform: 'Y', accountUid: String(id), first_full_done: 1 }],
    accountRecordsOf: async (_, uid) => {
      visits.push(uid);
      return [yRecord(Number(uid) + 100)];
    },
    siteCapacity: () => 1,
    coverProvider: connection.provider,
    similarity: async () => ({ ok: true }),
  });
  const generator = createCoverGenerator({
    concurrency: 1,
    cache: {
      has: id => cached.has(id), read: id => cached.get(id),
      write: row => cached.set(row.workId, row),
    },
    factsOf: workId => ({
      workId, artistId: workId, relPath: null,
      versions: [{ source: 'Y', sourcePid: String(workId), status: 'ok' }],
    }),
    priority: { pick: () => 'Y' },
    clients: () => ({ fetchPosts: async () => ({ ok: true, works: [{ fileUrl: 'http://fixture.invalid/image.png' }] }) }),
    session: () => null,
    fetchRemote: async () => {
      started.resolve();
      await hold.promise;
      return { ok: true, status: 200, headers: { contentType: 'image/png' }, body: png };
    },
    publish: onCoverReady,
  });
  connection.connect(generator);
  const busy = connection.provider.coverOf({ workId: 999 });
  await started.promise;
  for (let id = 1; id <= 12; id++) queue.submit(id);
  const sweep = engine.enqueueRescan();
  try {
    await t.waitFor(() => assert.equal(visits.length, 12));
    await sweep;
    assert.equal(generator.queueStats().queued, 12);
    const receipts = repository.listLatestPairReceipts();
    assert.equal(receipts.length, 12);
    assert.ok(receipts.every(row => !row.coverOk && !row.similarityOk));
  } finally {
    hold.resolve();
    await Promise.all([busy, sweep]);
  }
  await t.waitFor(() => assert.equal(repository.listLatestPairReceipts().filter(row => row.similarityOk).length, 12));
});

test('637 a ready event before the ordered receipt is retained', async t => {
  const crawl = setupCrawl(t);
  const roundId = crawl.rounds.ensureStartupRound().id;
  const { task } = crawl.scheduler.ensureTask({ artistId: 1, roundId, scope: 'incremental' });
  let ready = false;
  const engine = createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'Y', accountUid: '1' }],
    fetchRecords: async () => [yRecord(42)],
    pairs: {
      async cover({ workId }) {
        if (ready) return { ok: true };
        ready = true;
        await engine.onCoverReady({ workId, artistId: 1 });
        return { ok: false, pending: true };
      },
      similarity: async () => ({ ok: true }),
    },
  });
  await engine.executeTask(task);
  assert.deepEqual(crawl.repository.listLatestPairReceipts().map(row => row.similarityOk), [true]);
});
