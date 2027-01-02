import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import { setTimeout as delay } from 'node:timers/promises';
import { DatabaseSync } from 'node:sqlite';
import sharp from 'sharp';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createPairExecutor } from '../../../src/server/similarity/executor.js';
import * as comparator from '../../../src/server/similarity/comparator.js';

test('686 ensureBatch prefetches covers concurrently while preserving order and partial commit on pending', async context => {
  const db = new DatabaseSync(':memory:');
  context.after(() => db.close());
  migrate(db);
  const stores = createSimilarityStores(db);

  let inFlight = 0;
  let maxInFlight = 0;
  const executor = createPairExecutor({
    repository: stores.ports.executor,
    async factsOf(pair) {
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      try {
        await delay(15);
        return [
          { coverState: 'available', cover: Buffer.from(`a-${pair.workId}`) },
          { coverState: 'available', cover: Buffer.from(`b-${pair.peerWorkId}`) },
        ];
      } finally {
        inFlight -= 1;
      }
    },
    metricsOfBatch: async (inputs) => inputs.map(() => 1),
    comparePair: () => 'no_match',
  });

  const pairs = Array.from({ length: 8 }, (_, i) => ({
    workId: 1, pageKey: null, peerWorkId: i + 2, peerPageKey: null,
  }));
  const res = await executor.ensureBatch(pairs, { artistId: 7, roundId: null, origin: 'admission' });
  assert.equal(res.completed.length, 8);
  assert.deepEqual(res.completed.map(f => f.peerWorkId), [2, 3, 4, 5, 6, 7, 8, 9]);
  assert.ok(maxInFlight >= 4, `expected concurrent cover fetch (>=4), got maxInFlight=${maxInFlight}`);

  // Control: partial commit prefix + rethrow cover_pending in exact pair order.
  const executorPending = createPairExecutor({
    repository: stores.ports.executor,
    async factsOf(pair) {
      await delay(pair.peerWorkId === 12 ? 2 : 10);
      if (pair.peerWorkId === 13) return [{ coverState: 'available', cover: Buffer.from('x') }, { coverState: 'pending' }];
      return [
        { coverState: 'available', cover: Buffer.from(`a-${pair.workId}`) },
        { coverState: 'available', cover: Buffer.from(`b-${pair.peerWorkId}`) },
      ];
    },
    metricsOfBatch: async (inputs) => inputs.map(() => 1),
    comparePair: () => 'match',
  });
  const pendingPairs = Array.from({ length: 6 }, (_, i) => ({
    workId: 10, pageKey: null, peerWorkId: i + 11, peerPageKey: null,
  }));
  await assert.rejects(
    () => executorPending.ensureBatch(pendingPairs, { artistId: 7, roundId: null, origin: 'admission' }),
    (err) => err?.code === 'cover_pending' && err.workIds?.[0] === 13,
  );
  const committed = stores.pairs.listCompletedPairFacts(7, { matchesOnly: true });
  assert.deepEqual(committed.map(f => f.peerWorkId).sort((a, b) => a - b), [11, 12]);
});

test('686 metricsOfBatch scales fingerprint concurrency beyond 2 and preserves exact metrics parity', async () => {
  const expectedMin = Math.min(8, Math.max(2, os.availableParallelism()));
  assert.ok(
    typeof comparator.FINGERPRINT_CONCURRENCY === 'number' && comparator.FINGERPRINT_CONCURRENCY >= expectedMin,
    `expected FINGERPRINT_CONCURRENCY >= ${expectedMin}, got ${comparator.FINGERPRINT_CONCURRENCY}`,
  );
  const colors = ['#112233', '#445566', '#778899', '#aa2211', '#22aa44', '#2244aa'];
  const bufs = await Promise.all(colors.map(background =>
    sharp({ create: { width: 40, height: 40, channels: 3, background } }).png().toBuffer()));
  const pairs = bufs.slice(1).map(b => [bufs[0], b]);
  const batch = await comparator.metricsOfBatch(pairs);
  const singles = await Promise.all(pairs.map(([a, b]) => comparator.metricsOfPair(a, b)));
  assert.deepEqual(batch, singles);
});

test('686 ensureBatch commits cover_unavailable failures and >32 pairs in a single main-DB transaction', async (context) => {
  const db = new DatabaseSync(':memory:');
  context.after(() => db.close());
  migrate(db);
  const stores = createSimilarityStores(db);

  // Case 1: mixed available + cover_unavailable -> 1 single COMMIT instead of 1 per failure + 1 for completed
  const execSpy = context.mock.method(db, 'exec');
  const executor1 = createPairExecutor({
    repository: stores.ports.executor,
    async factsOf(pair) {
      if (pair.peerWorkId % 2 === 0) {
        return [{ coverState: 'available', cover: Buffer.from('a') }, { coverState: 'unavailable' }];
      }
      return [
        { coverState: 'available', cover: Buffer.from('a') },
        { coverState: 'available', cover: Buffer.from(`b-${pair.peerWorkId}`) },
      ];
    },
    metricsOfBatch: async (inputs) => {
      if (inputs.length > 32) throw new RangeError('pair_batch_limit');
      return inputs.map(() => 1);
    },
    comparePair: () => 'no_match',
  });

  const mixed = Array.from({ length: 8 }, (_, i) => ({
    workId: 1, pageKey: null, peerWorkId: i + 2, peerPageKey: null,
  }));
  const res1 = await executor1.ensureBatch(mixed, {
    artistId: 7, roundId: null, origin: 'admission', continueOnPeerUnavailable: 1,
  });
  assert.equal(res1.completed.length, 4);
  assert.equal(res1.skipped.length, 4);
  const commitsAfterMixed = execSpy.mock.calls.filter(c => c.arguments[0] === 'COMMIT').length;
  assert.equal(commitsAfterMixed, 1, `expected 1 batched COMMIT for mixed batch, got ${commitsAfterMixed}`);

  // Case 2: 64 pairs -> chunks metricsOfBatch at <= 32, commits all 64 in 1 single COMMIT
  const bigPairs = Array.from({ length: 64 }, (_, i) => ({
    workId: 100, pageKey: null, peerWorkId: i + 101, peerPageKey: null,
  }));
  const executor2 = createPairExecutor({
    repository: stores.ports.executor,
    async factsOf(pair) {
      return [
        { coverState: 'available', cover: Buffer.from('a') },
        { coverState: 'available', cover: Buffer.from(`b-${pair.peerWorkId}`) },
      ];
    },
    metricsOfBatch: async (inputs) => {
      if (inputs.length > 32) throw new RangeError('pair_batch_limit');
      return inputs.map(() => 1);
    },
    comparePair: () => 'no_match',
  });
  const res2 = await executor2.ensureBatch(bigPairs, { artistId: 7, roundId: null, origin: 'new' });
  assert.equal(res2.completed.length, 64);
  const commitsAfterBig = execSpy.mock.calls.filter(c => c.arguments[0] === 'COMMIT').length;
  assert.equal(commitsAfterBig, 2, `expected 1 additional COMMIT for 64-pair batch, got ${commitsAfterBig - 1}`);
});
