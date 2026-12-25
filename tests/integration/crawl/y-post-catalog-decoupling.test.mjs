import assert from 'node:assert/strict';
import test from 'node:test';
import { setImmediate as turn } from 'node:timers/promises';
import { createEngine } from '../../../src/server/crawl/engine.js';
import { createGates } from '../../../src/server/crawl/gates.js';
import { createRescanRunner } from '../../../src/server/crawl/rescan-runner.js';
import { createTaskDrain } from '../../../src/server/crawl/task-drain.js';
import { setupCrawl, yRecord } from '../../unit/crawl/_crawl-fixture.js';

test('T2-1 rescan-runner dynamically scales maxPostCatalog with Y port count (> 8 on 6 ports, still bounded)', async (t) => {
  const now = 1_700_000_000_000;
  const c = setupCrawl(t, { clock: () => now });
  const gates = createGates({ repository: c.repository, clock: () => now });
  const held = [];
  let releaseAll = false;
  let maxActive = 0;
  let active = 0;

  const engine = createEngine({
    repository: c.repository,
    rounds: c.rounds,
    scheduler: c.scheduler,
    gates,
    admission: { admitSourceRecord: () => ({ workId: 1, result: 'independent' }) },
    fetchRecords: async (_platform, _uid, _auth, options = {}) => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      try {
        options.onCatalogFetched?.();
        if (!releaseAll) {
          const blocker = Promise.withResolvers();
          held.push(blocker);
          await blocker.promise;
        }
        return [];
      } finally {
        active -= 1;
      }
    },
    authorization: () => null,
    pixivCapacity: () => 0,
    siteCapacity: (site) => (site === 'Y' ? 6 : 0),
    accountsOf: (id) => [{ platform: 'Y', accountUid: `y-${id}`, first_full_done: 1 }],
    pairs: { cover: async () => ({ ok: true }), similarity: async () => ({ ok: true }) },
    clock: () => now,
  });

  const drain = createTaskDrain({
    waitingForPort: new Set(),
    pixivCapacity: () => 0,
    siteCapacity: (site) => (site === 'Y' ? 6 : 0),
    clock: () => now,
    repository: c.repository,
    scheduler: c.scheduler,
    accountsOf: (id) => [{ platform: 'Y', accountUid: `y-${id}`, first_full_done: 1 }],
    executeTask: engine.executeTask,
    isImportPending: () => false,
    publishing: { promoteSettledArtists() {}, settle() {} },
  });

  const runner = createRescanRunner({
    repository: c.repository,
    rounds: c.rounds,
    scheduler: c.scheduler,
    accountsOf: (id) => [{ platform: 'Y', accountUid: `y-${id}`, first_full_done: 1 }],
    executeTask: engine.executeTask,
    isImportPending: () => false,
    clock: () => now,
    pixivCapacity: () => 0,
    siteCapacity: (site) => (site === 'Y' ? 6 : 0),
    slots: drain.slots,
  });

  for (let artistId = 1; artistId <= 60; artistId += 1) c.queue.submit(artistId);
  const sweep = runner.enqueueRescan();
  for (let i = 0; i < 120; i += 1) await turn();

  assert.ok(held.length >= 24, `6 Y ports must allow > 8 postCatalog rescans (got ${held.length})`);
  assert.ok(maxActive <= 56, `6 Y ports postCatalog must stay bounded (got ${maxActive})`);

  releaseAll = true;
  for (const b of held) b.resolve();
  await sweep;
});

test('T2-2 single-artist Y postCatalog overlaps cover fetches concurrently across multiple ports while preserving ordered progress and receipts', async (t) => {
  const c = setupCrawl(t);
  const gates = createGates({ repository: c.repository, clock: c.clock });
  const records = [101, 102, 103, 104, 105, 106].map((pid) => yRecord(pid));
  let inFlightCovers = 0;
  let peakCovers = 0;
  const pendingCovers = [];
  const similarityOrder = [];

  const engine = createEngine({
    repository: c.repository,
    rounds: c.rounds,
    scheduler: c.scheduler,
    gates,
    admission: c.admission,
    fetchRecords: async () => records,
    authorization: () => null,
    pixivCapacity: () => 0,
    siteCapacity: (site) => (site === 'Y' ? 6 : 0),
    accountsOf: () => [{ platform: 'Y', accountUid: 'y-artist', first_full_done: 1 }],
    pairs: {
      async cover(ref) {
        inFlightCovers += 1;
        peakCovers = Math.max(peakCovers, inFlightCovers);
        const gate = Promise.withResolvers();
        pendingCovers.push({ ref, gate });
        const timer = setTimeout(() => gate.resolve(), 40);
        timer.unref?.();
        if (pendingCovers.length >= 3) {
          for (const item of pendingCovers.splice(0)) item.gate.resolve();
        }
        try {
          await gate.promise;
          return { ok: true };
        } finally {
          clearTimeout(timer);
          inFlightCovers -= 1;
        }
      },
      async similarity(ref) {
        similarityOrder.push(ref.sourcePid);
        return { ok: true };
      },
    },
    clock: c.clock,
  });

  const round = c.rounds.ensureStartupRound();
  const { task } = c.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'full_history' });
  const run = engine.executeTask(task);

  const timeout = setTimeout(() => {
    for (const item of pendingCovers.splice(0)) item.gate.resolve();
  }, 500);
  timeout.unref?.();
  await run;
  clearTimeout(timeout);

  assert.ok(peakCovers >= 3, `multi-port artist postCatalog must fetch covers concurrently (peak=${peakCovers})`);
  assert.deepEqual(similarityOrder, ['101', '102', '103', '104', '105', '106']);
  const settled = c.repository.getTask(task.id);
  assert.equal(settled.status, 'done');
  assert.equal(c.repository.listLatestPairReceipts().filter((r) => r.coverOk && r.similarityOk).length, 6);
});
