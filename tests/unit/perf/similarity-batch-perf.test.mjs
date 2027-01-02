import test from 'node:test';
import assert from 'node:assert/strict';
import { createPairExecutor } from '../../../src/server/similarity/executor.js';
import { createSimilarityRunner } from '../../../src/server/similarity/runner.js';
import { planPairs } from '../../../src/server/similarity/pairing.js';
import { migrateMatrix } from '../../../src/server/similarity/matrix.js';
import * as comparator from '../../../src/server/similarity/comparator.js';
import { migrate, openDatabase } from '../../../src/server/db.js';

test('createPairExecutor routes pair writes through enqueueWrite and flushes metricsOfBatch incrementally', async () => {
  const savedBatches = [];
  let enqueueCalls = 0;
  const emitted = [];
  const batchSizes = [];

  const executor = createPairExecutor({
    enqueueWrite: async (fn) => {
      enqueueCalls += 1;
      await Promise.resolve();
      return fn();
    },
    repository: {
      missingPairs: (pairs) => pairs,
      savePairFacts: (facts) => savedBatches.push(facts),
      getCompletedPairFact: () => null,
      savePairFact: (fact) => savedBatches.push([fact]),
      recordPairFailure: (failure) => savedBatches.push([failure]),
    },
    factsOf: async () => [
      { coverState: 'ready', cover: Buffer.alloc(16) },
      { coverState: 'ready', cover: Buffer.alloc(16) },
    ],
    metricsOfPair: async () => ({ score: 0 }),
    metricsOfBatch: async (inputs) => {
      batchSizes.push(inputs.length);
      return inputs.map(() => ({ score: 0 }));
    },
    comparePair: () => 'no_match',
  });

  executor.subscribePairCompleted((ev) => emitted.push(ev));

  const pairs = Array.from({ length: 40 }, (_, i) => ({
    workId: 1,
    pageKey: null,
    peerWorkId: 100 + i,
    peerPageKey: null,
  }));
  await executor.ensureBatch(pairs, { artistId: 1, roundId: 1, origin: 'admission' });

  assert.equal(enqueueCalls, 1, 'ensureBatch must persist pair facts through enqueueWrite');
  assert.equal(savedBatches.length, 1);
  assert.equal(savedBatches[0].length, 40);
  assert.equal(emitted.length, 40);
  assert.deepEqual(batchSizes, [32, 8]);

  await executor.ensure({ workId: 1, pageKey: null, peerWorkId: 999, peerPageKey: null }, { artistId: 1 });
  assert.equal(enqueueCalls, 2, 'ensure must also persist pair facts through enqueueWrite');
});

test('createSimilarityRunner.resume serializes same-artist running rounds and bounds cross-artist concurrency', async () => {
  const runningRounds = [
    { id: 1, artistId: 582, relatedRoundId: 1 },
    { id: 2, artistId: 582, relatedRoundId: 2 },
    { id: 3, artistId: 582, relatedRoundId: 3 },
    { id: 4, artistId: 24, relatedRoundId: 4 },
    { id: 5, artistId: 25, relatedRoundId: 5 },
    { id: 6, artistId: 26, relatedRoundId: 6 },
  ];
  const pagesByRound = new Map(runningRounds.map((r) => [
    r.id,
    [
      { workId: r.id * 10 + 1, pageKey: null, qualifiedNew: 1 },
      { workId: r.id * 10 + 2, pageKey: null, qualifiedNew: 0 },
    ],
  ]));
  const statusByRound = new Map(runningRounds.map((r) => [r.id, 'running']));
  const completedFacts = [];
  const activeByArtist = new Map();
  let maxSameArtistActive = 0;
  let globalActive = 0;
  let maxGlobalActive = 0;

  const runner = createSimilarityRunner({
    repository: {
      listRunningRounds: () => runningRounds.filter((r) => statusByRound.get(r.id) === 'running'),
      readRunningRound: ({ roundId, statusOnly }) => {
        const r = runningRounds.find((x) => x.id === roundId);
        if (!r || statusByRound.get(roundId) !== 'running') return null;
        return statusOnly
          ? { roundId: r.id, artistId: r.artistId }
          : { roundId: r.id, artistId: r.artistId, relatedRoundId: null, pages: pagesByRound.get(roundId) };
      },
      listCompletedPairFacts: (artistId) => completedFacts.filter((f) => f.artistId === artistId),
      listPairFacts: () => [],
      materializeRunningClusters: () => null,
      expandRunningRound: ({ roundId }) => pagesByRound.get(roundId),
      completeRound: ({ roundId }) => {
        statusByRound.set(roundId, 'completed');
        return { reordered: false };
      },
      getLatestCompletedRound: () => null,
      listClusters: () => [],
    },
    executor: {
      async ensureBatch(pairs, { artistId }) {
        globalActive += 1;
        maxGlobalActive = Math.max(maxGlobalActive, globalActive);
        const cur = (activeByArtist.get(artistId) ?? 0) + 1;
        activeByArtist.set(artistId, cur);
        maxSameArtistActive = Math.max(maxSameArtistActive, cur);
        await new Promise((r) => setTimeout(r, 25));
        for (const pair of pairs) {
          completedFacts.push({ artistId, ...pair, pairState: 'completed', pairResult: 'no_match', pairOrigin: 'new' });
        }
        activeByArtist.set(artistId, activeByArtist.get(artistId) - 1);
        globalActive -= 1;
        return { completed: pairs, skipped: [] };
      },
    },
    publish: () => {},
    cardsOf: () => [],
    orderOf: () => [],
    relatedRoundOf: () => null,
    roundSettledOf: () => true,
  });

  runner.resume();
  for (let i = 0; i < 200 && [...statusByRound.values()].some((s) => s === 'running'); i += 1) {
    await new Promise((r) => setTimeout(r, 10));
  }
  assert.equal([...statusByRound.values()].every((s) => s === 'completed'), true, 'all resumed rounds must complete');
  assert.equal(maxSameArtistActive, 1, `same artist must not run rounds concurrently, got ${maxSameArtistActive}`);
  assert.ok(maxGlobalActive <= 2, `resume concurrency must be bounded <= 2, got ${maxGlobalActive}`);
});

test('migrateMatrix processes more than 128 rows in a single slice when budget allows', () => {
  const db = openDatabase(':memory:');
  migrate(db);
  db.prepare("INSERT INTO artist (id, status) VALUES (1, 'confirmed')").run();
  const insert = db.prepare(
    `INSERT INTO similarity_pair (artist_id, round_id, work_id, page_key, peer_work_id, peer_page_key,
      pair_result, pair_state, pair_origin, reason, created_at)
     VALUES (1, NULL, ?, NULL, ?, NULL, 'no_match', 'completed', 'new', NULL, 1000)`,
  );
  db.exec('BEGIN');
  for (let i = 1; i <= 300; i += 1) insert.run(i, i + 1000);
  db.exec('COMMIT');
  db.prepare('INSERT INTO similarity_conversion (cursor, ceiling) VALUES (0, 300)').run();

  const more = migrateMatrix(db, 2000);
  const remaining = db.prepare('SELECT COUNT(*) AS n FROM similarity_pair').get().n;
  assert.equal(more, false, '300 rows within ample budget should finish in one slice instead of capping at 128');
  assert.equal(remaining, 0);
  db.close();
});

test('planPairs filters pending pairs accurately without indexing unrelated old-vs-old pairs', () => {
  const cards = [];
  for (let i = 1; i <= 400; i += 1) {
    cards.push({ workId: i, pageKey: null, qualifiedNew: i <= 3 ? 1 : 0 });
  }
  const previousFacts = [];
  for (let i = 10; i < 60; i += 1) {
    for (let j = i + 1; j < 80; j += 1) {
      previousFacts.push({
        workId: i, pageKey: null, peerWorkId: j, peerPageKey: null,
        pairState: 'completed', pairResult: 'no_match', pairOrigin: 'new',
      });
    }
  }
  previousFacts.push(
    { workId: 1, pageKey: null, peerWorkId: 50, peerPageKey: null, pairState: 'completed', pairResult: 'no_match', pairOrigin: 'new' },
    { workId: 2, pageKey: null, peerWorkId: 1, peerPageKey: null, pairState: 'completed', pairResult: 'no_match', pairOrigin: 'new' },
  );
  const pending = [...planPairs({ cards, previousFacts, batchSize: 128 }).pending].flat();
  assert.equal(pending.length, 1192);
  assert.equal(pending.some((p) => (p.workId === 1 && p.peerWorkId === 50) || (p.workId === 1 && p.peerWorkId === 2)), false);
});

test('createPairExecutor reuses round-scoped fingerprintCache across batches without rereading covers from disk', async () => {
  assert.equal(typeof comparator.fingerprintOf, 'function', 'comparator must export fingerprintOf');
  assert.equal(typeof comparator.metricsOfFingerprintsBatch, 'function', 'comparator must export metricsOfFingerprintsBatch');

  const coverReadsByPage = new Map();
  const saved = [];
  const executor = createPairExecutor({
    repository: {
      missingPairs: (pairs) => pairs,
      savePairFacts: (facts) => { saved.push(...facts); },
    },
    metricsOfPair: async () => { throw new Error('should not use metricsOfPair'); },
    metricsOfBatch: async () => { throw new Error('should use fingerprintCache fast path'); },
    fingerprintOf: async (buf) => ({ data: Buffer.alloc(2072, buf[0]), mean: buf[0], variance: 150 }),
    metricsOfFingerprintsBatch: comparator.metricsOfFingerprintsBatch,
    comparePair: () => 'no_match',
    async factsOf(pair, pages) {
      const read = (workId) => {
        const key = `${workId}#`;
        if (!pages.has(key)) {
          coverReadsByPage.set(key, (coverReadsByPage.get(key) ?? 0) + 1);
          pages.set(key, Promise.resolve({ coverState: 'available', cover: Buffer.from([workId & 0xff, 1, 2, 3]) }));
        }
        return pages.get(key);
      };
      return Promise.all([read(pair.workId), read(pair.peerWorkId)]);
    },
  });

  const allPairs = [];
  for (let n = 1; n <= 10; n += 1) {
    for (let o = 101; o <= 120; o += 1) {
      allPairs.push({ workId: n, pageKey: null, peerWorkId: o, peerPageKey: null });
    }
  }
  const fingerprintCache = new Map();
  for (let i = 0; i < allPairs.length; i += 25) {
    await executor.ensureBatch(allPairs.slice(i, i + 25), {
      artistId: 582, roundId: 941, origin: 'new', continueOnCoverFailure: true, fingerprintCache,
    });
  }

  assert.equal(saved.length, 200);
  const maxReadsPerPage = Math.max(...coverReadsByPage.values());
  assert.equal(maxReadsPerPage, 1, `each page cover must be read at most once per round (got ${maxReadsPerPage})`);
  assert.equal(coverReadsByPage.size, 30, 'only 30 unique pages should be read');
});
