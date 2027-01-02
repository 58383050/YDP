import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createPairExecutor } from '../../../src/server/similarity/executor.js';
import { createSimilarityAdmission } from '../../../src/server/similarity/admission.js';

test('admission reuses cached peer fingerprints across works and invalidates when cover changes', async (context) => {
  const db = new DatabaseSync(':memory:');
  context.after(() => db.close());
  migrate(db);
  const stores = createSimilarityStores(db);

  const coverReads = new Map();
  const fpComputes = new Map();
  const executor = createPairExecutor({
    repository: stores.ports.executor,
    factsOf(pair, pages) {
      const read = (workId, pageKey) => {
        const key = `${workId}#${pageKey ?? ''}`;
        if (!pages.has(key)) {
          coverReads.set(key, (coverReads.get(key) ?? 0) + 1);
          pages.set(key, Promise.resolve({ coverState: 'available', cover: Buffer.from(`img-${key}`) }));
        }
        return pages.get(key);
      };
      return Promise.all([read(pair.workId, pair.pageKey), read(pair.peerWorkId, pair.peerPageKey)]);
    },
    fingerprintOf(cover) {
      const id = cover.toString();
      fpComputes.set(id, (fpComputes.get(id) ?? 0) + 1);
      return Promise.resolve({ data: Buffer.alloc(16), mean: 1, variance: 100 });
    },
    metricsOfFingerprintsBatch(fpPairs) {
      return fpPairs.map(() => ({ direct: false, aligned: false }));
    },
    metricsOfPair: () => ({ direct: false, aligned: false }),
    metricsOfBatch: (items) => items.map(() => ({ direct: false, aligned: false })),
    comparePair: () => 'no_match',
  });

  const pages = [
    { workId: 1, pageKey: 'p0' },
    { workId: 2, pageKey: 'p0' },
    { workId: 3, pageKey: 'p0' },
    { workId: 4, pageKey: 'p0' },
  ];
  const admission = createSimilarityAdmission({
    executor,
    artistOf: () => 7,
    admittedPagesOf: () => pages,
  });

  // Admit work 2 against peers 1, 3, 4 -> each cover read once.
  assert.deepEqual(await admission.similarity({ workId: 2 }), { ok: true });
  assert.equal(coverReads.get('1#p0'), 1);
  assert.equal(coverReads.get('3#p0'), 1);
  assert.equal(coverReads.get('4#p0'), 1);

  // Admit work 3 against peers 1, 2, 4 -> all peers already cached in admission fingerprintCache!
  assert.deepEqual(await admission.similarity({ workId: 3 }), { ok: true });
  assert.equal(coverReads.get('1#p0'), 1, 'peer 1#p0 should not be re-read from disk');
  assert.equal(coverReads.get('4#p0'), 1, 'peer 4#p0 should not be re-read from disk');
  assert.equal(fpComputes.get('img-1#p0'), 1, 'peer 1#p0 fingerprint should only be computed once');

  // Invalidate work 1's cover -> next work admission must re-read 1#p0.
  admission.invalidateCover({ workId: 1, pageKey: 'p0' });
  pages.push({ workId: 5, pageKey: 'p0' });
  assert.deepEqual(await admission.similarity({ workId: 5 }), { ok: true });
  assert.equal(coverReads.get('1#p0'), 2, 'invalidated cover 1#p0 must be re-read');
  assert.equal(coverReads.get('4#p0'), 1, 'non-invalidated peer 4#p0 stays cached');
});

test('mid-flight invalidateCover while a cached peer is in pages placeholder never passes null to fingerprintOf', async (context) => {
  const db = new DatabaseSync(':memory:');
  context.after(() => db.close());
  migrate(db);
  const stores = createSimilarityStores(db);

  let releaseSlowCover;
  let triggerInvalidate = false;
  let admission;
  const executor = createPairExecutor({
    repository: stores.ports.executor,
    factsOf(pair, pages) {
      const read = (workId, pageKey) => {
        const key = `${workId}#${pageKey ?? ''}`;
        if (!pages.has(key)) {
          if (workId === 3 && triggerInvalidate) {
            // Simulate invalidateCover firing while work 3's cover is in-flight and peer 1#p0 was already placeholder-cached.
            pages.set(key, new Promise((resolve) => {
              releaseSlowCover = () => resolve({ coverState: 'available', cover: Buffer.from(`img-${key}`) });
            }));
            admission.invalidateCover({ workId: 1, pageKey: 'p0' });
          } else {
            pages.set(key, Promise.resolve({ coverState: 'available', cover: Buffer.from(`img-${key}`) }));
          }
        }
        return pages.get(key);
      };
      return Promise.all([read(pair.workId, pair.pageKey), read(pair.peerWorkId, pair.peerPageKey)]);
    },
    fingerprintOf(cover) {
      assert.ok(Buffer.isBuffer(cover), `fingerprintOf must receive Buffer, got ${cover}`);
      return Promise.resolve({ data: Buffer.alloc(16), mean: 1, variance: 100 });
    },
    metricsOfFingerprintsBatch: (fpPairs) => fpPairs.map(() => ({ direct: false, aligned: false })),
    metricsOfPair: () => ({ direct: false, aligned: false }),
    metricsOfBatch: (items) => items.map(() => ({ direct: false, aligned: false })),
    comparePair: () => 'no_match',
  });

  const pages = [
    { workId: 1, pageKey: 'p0' },
    { workId: 2, pageKey: 'p0' },
  ];
  admission = createSimilarityAdmission({ executor, artistOf: () => 7, admittedPagesOf: () => pages });

  // First admission populates 1#p0 in fingerprintCache.
  assert.deepEqual(await admission.similarity({ workId: 2 }), { ok: true });

  // Second admission puts 1#p0 placeholder ({ cover: null }) in pages, then invalidateCover deletes 1#p0 before 3#p0 resolves.
  pages.push({ workId: 3, pageKey: 'p0' });
  triggerInvalidate = true;
  const pending = admission.similarity({ workId: 3 });
  while (!releaseSlowCover) await new Promise((r) => setImmediate(r));
  releaseSlowCover();
  assert.deepEqual(await pending, { ok: true });
});
