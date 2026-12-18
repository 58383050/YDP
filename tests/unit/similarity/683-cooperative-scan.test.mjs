import test from 'node:test';
import assert from 'node:assert/strict';
import { createAdmittedPages } from '../../../src/server/waterfall/admitted-pages.js';
import { createSimilarityRunner } from '../../../src/server/similarity/runner.js';

test('683 one priority read covers all published pages in an admission scan', async () => {
  let reads = 0;
  const rows = Array.from({ length: 129 }, (_, workId) => ({ workId }));
  const reader = createAdmittedPages({ gates: { pendingSet: () => [] },
    priority: { orderFor() { reads++; return ['Y', 'D']; } },
    released: { listReleased: () => rows, sourcesOf: () => [{ source: 'D', postedAt: 123 }] },
    pageIdentity: { versionRowsOf: () => [], pageKeysOf: () => [null] } });
  const pages = await reader.scanAdmittedPages(1, 2);
  assert.equal(pages.length, rows.length);
  assert.ok(pages.every(page => page.source === 'D' && page.postedAt === 123));
  assert.equal(reads, 1);
});

test('683 large admission scan yields between rows and preserves synchronous identities', async () => {
  let turns = 0;
  const rows = Array.from({ length: 129 }, (_, workId) => ({ workId, source: 'D' }));
  const reader = createAdmittedPages({ gates: { pendingSet: () => rows }, priority: {},
    released: { crawlRowOf: row => row, listReleased: () => [], sourcesOf: () => [] },
    pageIdentity: { versionRowsOf: () => [], pageKeysOf: () => [] } });
  setImmediate(() => turns++);
  const result = await reader.scanAdmittedPages(1, 2);
  assert.equal(turns, 1);
  assert.deepEqual(result, reader.admittedPagesOf(1, 2));
});

test('683 restored round lets I/O run between pairs and avoids reloading every page per pair', async () => {
  let count = 0;
  let reads = 0;
  let observed;
  const pages = Array.from({ length: 80 }, (_, workId) => ({ workId, qualifiedNew: Number(!workId) }));
  const repository = { listRunningRounds: () => [{ id: 1 }], listCompletedPairFacts: () => [],
    readRunningRound({ statusOnly }) {
      if (!statusOnly) reads++;
      return { roundId: 1, artistId: 2, relatedRoundId: 3, pages };
    }, materializeRunningClusters() {} };
  const runner = createSimilarityRunner({ repository, roundSettledOf: () => false,
    executor: { async ensure() { if (++count === 1) setImmediate(() => { observed = count; }); } } });
  await runner.runPending();
  assert.equal(count, 79);
  assert.ok(observed > 0 && observed < count);
  assert.equal(reads, 2);
});

test('683 a fully reused round yields while checking pairs without executing them again', async () => {
  const pages = Array.from({ length: 42 }, (_, workId) => ({ workId, qualifiedNew: 1 }));
  const facts = pages.flatMap(({ workId }) => pages.slice(workId + 1).map(peer => ({
    workId, peerWorkId: peer.workId, pairState: 'completed', pairResult: 'no_match',
  })));
  let yielded = false;
  const repository = { listRunningRounds: () => [{ id: 1 }], listCompletedPairFacts: () => facts,
    readRunningRound: () => ({ roundId: 1, artistId: 2, relatedRoundId: 3, pages }), materializeRunningClusters() {} };
  let calls = 0;
  const runner = createSimilarityRunner({ repository, roundSettledOf: () => false,
    executor: { ensure() { calls++; } } });
  setImmediate(() => { yielded = true; });
  await runner.runPending();
  assert.equal(calls, 0);
  assert.equal(yielded, true);
});
