import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createServer } from 'node:http';
import { listenFree } from '../_listen.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createCoverWiring } from '../../../src/server/wiring/cover-domain.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { setupCrawl, yRecord } from '../../unit/crawl/_crawl-fixture.js';
import { createCrawlEngineWiring } from '../../../src/server/wiring/crawl-engine.js';
import { createCoverConnection } from '../../../src/server/cover/similarity-provider.js';
import { createSimilarityDomain } from '../../../src/server/wiring/similarity.js';

for (const mode of ['advance a crawl receipt', 'resume on background cover recovery', 'recover within the original round during rescan', 'exclude a single animated work']) {
test(`${mode === 'exclude a single animated work' ? 1098 : 1033} connected cover and real similarity admission ${mode}`, async (t) => {
  const excluded = mode === 'exclude a single animated work';
  const recover = !excluded && mode !== 'advance a crawl receipt';
  const overlap = mode === 'recover within the original round during rescan';
  let available = !recover;
  const { db, repository, rounds, scheduler, queue, clock } = setupCrawl(t);
  const cover = createCoverConnection();
  const frame = (background) => sharp({ create: { width: 12, height: 12, channels: 3, background } }).png().toBuffer();
  const png = await frame('#369');
  const bytes = excluded
    ? await sharp([png, await frame('orange')], { join: { animated: true } }).webp().toBuffer()
    : png;
  const requested = [];
  const origin = createServer((req, res) => {
    requested.push({
      url: req.url,
      published: [1, 2].some((workId) => waterfallDomain.repository.previewFacts(workId) !== null),
    });
    if (!available && req.url === '/id:6') return res.writeHead(500).end();
    res.writeHead(200, { 'content-type': excluded ? 'image/webp' : 'image/png' });
    res.end(bytes);
  });
  const port = await listenFree(origin);
  t.after(() => origin.close());
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-crawl-cover-'));
  t.after(() => fs.rmSync(dataDir, { recursive: true, force: true }));
  const identityRepo = createIdentityRepository(db);
  const waterfallDomain = createWaterfallDomain({
    db, crawlRepo: repository, identityRepo, clock,
    libraryRepo: { listFiles: () => [] },
    adapterRegistry: createAdapterRegistry(db),
  });
  const similarity = createSimilarityDomain({
    db, crawlRepo: repository, coverProvider: cover.provider, clock, identityRepo,
    waterfallFoundation: waterfallDomain,
  });
  let endRescan;
  let beginRescan;
  const rescanStarted = new Promise((resolve) => { beginRescan = resolve; });
  const rescanWait = new Promise((resolve) => { endRescan = resolve; });
  let visits = 0;
  const { engine, onCoverReady } = createCrawlEngineWiring({
    db, crawlRepo: repository, crawlRounds: rounds, crawlScheduler: scheduler, crawlQueue: queue, clock,
    accountRecordsOf: async () => {
      if (visits++ === 0) return excluded ? [yRecord(5)] : [yRecord(5), yRecord(6)];
      beginRescan();
      await rescanWait;
      return [];
    },
    accountsOf: () => [{ platform: 'Y', accountUid: '42' }],
    coverProvider: cover.provider, similarity: similarity.drive.admit,
  });
  const { generator, cache } = createCoverWiring({
    dataDir, db, waterfallDomain, publishCover: onCoverReady,
    clients: () => ({
      fetchPosts: async ({ tags }) => ({ ok: true, works: [{ fileUrl: `http://127.0.0.1:${port}/${tags}` }] }),
    }),
  });
  cover.connect({ getCover: generator.getCover });
  const round = rounds.ensureStartupRound();
  const { task } = scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  await engine.executeTask(task);
  if (excluded) {
    assert.deepEqual(requested, [{ url: '/id:5', published: false }]);
    assert.equal(cache.has(1, null), false);
    assert.equal(waterfallDomain.repository.previewFacts(1), null);
    assert.deepEqual(repository.listLatestPairReceipts().map(({ coverOk, similarityOk }) => [coverOk, similarityOk]), [[false, false]]);
    return;
  }
  if (recover) {
    assert.equal(repository.getTask(task.id).status, 'done');
    assert.deepEqual(repository.listWorksByRound(round.id).map((row) => row.release_state), ['partial_released', 'gate_pending']);
    let rescan;
    if (overlap) {
      queue.submit(1);
      rescan = engine.enqueueRescan();
      await rescanStarted;
    }
    try {
      available = true;
      for (let attempt = 0; attempt < 80 && repository.getRound(round.id).status !== 'closed'; attempt += 1) {
        await delay(100);
      }
      assert.equal(repository.getRound(round.id).status, 'closed');
      assert.deepEqual(requested.slice(2), [{ url: '/id:6', published: true }]);
      assert.equal(db.prepare('SELECT count(*) AS n FROM similarity_pair').get().n, 1);
    } finally {
      endRescan();
      await rescan;
    }
  }
  assert.deepEqual(requested.slice(0, 2), [
    { url: '/id:5', published: false },
    { url: '/id:6', published: false },
  ]);
  assert.equal(cache.has(1, null), true);
  assert.equal(cache.has(2, null), true);
  assert.ok(repository.listLatestPairReceipts().every(({ coverOk, similarityOk }) => coverOk && similarityOk));
  assert.equal(db.prepare('SELECT count(*) AS n FROM similarity_pair').get().n, 1);
  assert.deepEqual(repository.listWorksByRound(round.id).map((row) => row.release_state), [recover ? 'partial_released' : 'released', 'released']);
});
}
