import test from 'node:test';
import assert from 'node:assert/strict';
import { createRecordPairs } from '../../../src/server/crawl/record-pairs.js';

function makeHarness({ coverDelayMs = () => 2, simDelayMs = () => 20 } = {}) {
  let activeCovers = 0, peakCovers = 0;
  let activeSim = 0, peakSim = 0;
  const events = [];
  const rp = createRecordPairs({
    repository: {
      hasSuccessfulPairReceipt: () => false,
      recordPageFact: () => {},
      appendTaskEvent: (e) => events.push(e),
      listPairReceiptsAwaitingCover: () => [],
      getTask: (id) => ({ id, round_id: 1, artist_id: 10 }),
    },
    gates: { recordChecked: () => {}, submitCandidate: () => {} },
    admission: {
      admitSourceRecord: (rec) => ({ workId: Number(rec.sourcePid), result: 'new', pageKey: null }),
    },
    pairs: {
      async cover(ref) {
        activeCovers += 1;
        peakCovers = Math.max(peakCovers, activeCovers);
        await new Promise((r) => setTimeout(r, coverDelayMs(ref)));
        activeCovers -= 1;
        return { ok: true };
      },
      async similarity(ref) {
        activeSim += 1;
        peakSim = Math.max(peakSim, activeSim);
        await new Promise((r) => setTimeout(r, simDelayMs(ref)));
        activeSim -= 1;
        return { ok: true, pendingWorks: [] };
      },
    },
    clock: () => Date.now(),
    publishing: { settle: () => {} },
  });
  return {
    rp,
    events,
    peaks: () => ({ peakCovers, peakSim }),
  };
}

test('processRecord.batch scales cover prefetch (up to 12) and similarity concurrency (up to 4) while committing cursor in strict order', async () => {
  const { rp, peaks } = makeHarness({
    coverDelayMs: () => 5,
    // Record 0 finishes similarity slowest to prove cursor still commits in strict 0..13 order.
    simDelayMs: (ref) => (ref.workId === 1 ? 80 : 20),
  });
  const records = Array.from({ length: 14 }, (_, i) => ({
    source: 'Y',
    sourcePid: String(i + 1),
    resolution: '1000x1000',
  }));
  const committed = [];
  const ok = await rp.processRecord.batch({
    task: { id: 1, round_id: 1, artist_id: 10 },
    records,
    concurrency: 12,
    onProcessed: async (index) => { committed.push(index); },
  });
  assert.equal(ok, true);
  assert.deepEqual(committed, Array.from({ length: 14 }, (_, i) => i));
  assert.equal(peaks().peakCovers, 12);
  assert.equal(peaks().peakSim, 4);
});

test('processRecord.batch respects concurrency = 1 for strict pair-by-pair serial execution', async () => {
  const { rp, peaks } = makeHarness({ coverDelayMs: () => 5, simDelayMs: () => 20 });
  const records = Array.from({ length: 6 }, (_, i) => ({
    source: 'BLUESKY',
    sourcePid: String(i + 1),
    resolution: '1000x1000',
  }));
  const committed = [];
  await rp.processRecord.batch({
    task: { id: 2, round_id: 1, artist_id: 10 },
    records,
    concurrency: 1,
    onProcessed: async (index) => { committed.push(index); },
  });
  assert.deepEqual(committed, Array.from({ length: 6 }, (_, i) => i));
  assert.equal(peaks().peakCovers, 1);
  assert.equal(peaks().peakSim, 1);
});
