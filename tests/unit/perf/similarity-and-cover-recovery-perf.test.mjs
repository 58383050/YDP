import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createSimilarityDomain } from '../../../src/server/wiring/similarity.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';

function explain(db, sql, params = []) {
  return db.prepare(`EXPLAIN QUERY PLAN ${sql}`).all(...params).map((r) => r.detail).join(' | ');
}

test('guardrail: similarity_pair matchesOnly lookup uses a dedicated partial match index', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'r275-sim-match-idx-'));
  const db = openDatabase(path.join(dir, 'sim.db'));
  t.after(async () => {
    db.close();
    await fs.rm(dir, { recursive: true, force: true });
  });
  migrate(db);
  const identity = createIdentityRepository(db);
  const artistId = identity.createArtist({ selected: true });
  const stores = createSimilarityStores(db);

  const facts = [];
  for (let i = 1; i <= 200; i += 1) {
    facts.push({
      artistId,
      roundId: null,
      workId: 1,
      pageKey: 'p0',
      peerWorkId: i + 1,
      peerPageKey: 'p0',
      pairResult: i <= 3 ? 'match' : 'no_match',
      pairState: 'completed',
      pairOrigin: 'admission',
    });
  }
  stores.pairs.savePairFacts(facts);

  const sql = "SELECT work_id FROM similarity_pair WHERE artist_id = ? AND pair_state = 'completed' AND pair_result = 'match'";
  const plan = explain(db, sql, [artistId]);
  assert.match(plan, /idx_similarity_pair_artist_match/i, `matchesOnly query must use partial match index, got: ${plan}`);

  const matches = stores.pairs.listCompletedPairFacts(artistId, { matchesOnly: true });
  assert.equal(matches.length, 3);
});

test('guardrail: completing a batch of pairs coalesces similarity runner wakes per artist', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'r275-sim-coalesce-'));
  const db = openDatabase(path.join(dir, 'sim.db'));
  t.after(async () => {
    db.close();
    await fs.rm(dir, { recursive: true, force: true });
  });
  migrate(db);
  const identity = createIdentityRepository(db);
  const artistId = identity.createArtist({ selected: true });
  const crawlRepo = createCrawlRepository(db);

  // Create a minimal valid 1x1 PNG buffer for comparator.
  const png1x1 = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=',
    'base64',
  );
  const pages = Array.from({ length: 20 }, (_, i) => ({
    artistId,
    workId: i + 1,
    pageKey: 'p0',
    qualifiedNew: 1,
  }));

  let runningRoundQueries = 0;
  const origPrepare = db.prepare.bind(db);
  db.prepare = (sql) => {
    const stmt = origPrepare(sql);
    if (typeof sql === 'string' && sql.includes('FROM similarity_round') && sql.includes("status = 'running'")) {
      const origAll = stmt.all.bind(stmt);
      stmt.all = (...args) => {
        runningRoundQueries += 1;
        return origAll(...args);
      };
    }
    return stmt;
  };

  const domain = createSimilarityDomain({
    db,
    crawlRepo: {
      ...crawlRepo,
      artistOfWork: () => artistId,
      latestTaskRoundForArtist: () => null,
    },
    waterfallFoundation: {
      repository: {
        admittedPagesOf: () => pages,
        scanAdmittedPages: () => pages,
        cardsOf: () => pages,
      },
      orderProjection: { orderKeys: () => [] },
    },
    identityRepo: identity,
    coverProvider: {
      isConnected: () => true,
      coverOf: async () => ({ coverState: 'available', cover: png1x1 }),
      factsOf: async () => [
        { coverState: 'available', cover: png1x1 },
        { coverState: 'available', cover: png1x1 },
      ],
    },
    publish: () => {},
    clock: Date.now,
    isImportPending: () => false,
  });

  runningRoundQueries = 0;
  const res = await domain.drive.admit({ workId: 1 });
  assert.equal(res.ok, true);
  await new Promise((r) => setTimeout(r, 20));
  // 19 pairs completed in a single batch; runner wake must be coalesced instead of firing 19 times.
  assert.ok(
    runningRoundQueries <= 2,
    `expected <= 2 running-round wakes for 19 pairs in one batch, got ${runningRoundQueries}`,
  );
});
