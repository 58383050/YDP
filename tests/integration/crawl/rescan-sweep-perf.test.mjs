import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as turn } from 'node:timers/promises';
import { setupCrawl, createTestEngine } from '../../unit/crawl/_crawl-fixture.js';

test('rescan sweep does not scan claimPage/accountsOf inside a SQLite transaction or starve foreground I/O', async (t) => {
  const crawl = setupCrawl(t);
  const round = crawl.rounds.ensureStartupRound();
  for (let artistId = 1; artistId <= 20; artistId++) {
    crawl.scheduler.ensureTask({ roundId: round.id, artistId, scope: 'incremental' });
  }
  const rescanCount = 400;
  for (let artistId = 101; artistId <= 100 + rescanCount; artistId++) {
    crawl.queue.submit(artistId);
  }
  const eligibleD = crawl.queue.submit(999).entry;

  let claimPageCalls = 0;
  let claimPageInTx = 0;
  const origClaimPage = crawl.repository.claimPage;
  crawl.repository.claimPage = function (...args) {
    claimPageCalls += 1;
    if (crawl.db.isTransaction) claimPageInTx += 1;
    return origClaimPage.apply(this, args);
  };

  let accountsCalls = 0;
  let accountsInTx = 0;
  let scannedRescanArtists = 0;
  let foregroundRanAtScanned = null;

  const holdInc = Promise.withResolvers();
  const engine = createTestEngine(crawl, {
    pixivCapacity: () => 1,
    siteCapacity: () => 1,
    accountsOf(artistId) {
      accountsCalls += 1;
      if (crawl.db.isTransaction) accountsInTx += 1;
      if (artistId === 999) return [{ platform: 'D', accountUid: 'd999', first_full_done: 1 }];
      if (artistId >= 101 && artistId <= 100 + rescanCount) {
        scannedRescanArtists += 1;
        // Put non-backlogged D before backlogged P to reproduce the production hot path
        // where checking D misses blockedBy and triggers hasIncrementalBacklog('D').
        return [
          { platform: 'D', accountUid: `d${artistId}`, first_full_done: 1 },
          { platform: 'P', accountUid: `p${artistId}`, first_full_done: 1 },
        ];
      }
      return [{ platform: 'P', accountUid: `p${artistId}`, first_full_done: 1 }];
    },
    async fetchRecords(site) {
      if (site === 'P') await holdInc.promise;
      return [];
    },
  });

  const drain = engine.runTasks();
  // Let incremental drain settle into steady state with P busy/backlogged.
  for (let i = 0; i < 6; i++) await turn();

  const claimPageBeforeSweep = claimPageCalls;
  const accountsBeforeSweep = accountsCalls;
  scannedRescanArtists = 0;

  setImmediate(() => {
    foregroundRanAtScanned = scannedRescanArtists;
  });
  const sweep = engine.enqueueRescan();

  try {
    for (let i = 0; i < 40; i++) await turn();

    const sweepClaimPageCalls = claimPageCalls - claimPageBeforeSweep;
    const sweepAccountsCalls = accountsCalls - accountsBeforeSweep;

    assert.equal(claimPageInTx, 0,
      `claimPage must never run inside a SQLite transaction, saw ${claimPageInTx}`);
    assert.equal(accountsInTx, 0,
      `accountsOf must never run inside a SQLite transaction during rescan sweep, saw ${accountsInTx}`);
    assert.ok(sweepClaimPageCalls <= 12,
      `hasIncrementalBacklog must not rescan claimPage per candidate, saw ${sweepClaimPageCalls} calls`);
    assert.ok(sweepAccountsCalls <= rescanCount + 120,
      `rescan sweep must not multiply accountsOf by backlog size, saw ${sweepAccountsCalls} calls`);
    assert.ok(
      foregroundRanAtScanned !== null && foregroundRanAtScanned > 0 && foregroundRanAtScanned < rescanCount,
      `foreground callback must interleave before scanning all ${rescanCount} candidates, ran at ${foregroundRanAtScanned}`,
    );
    assert.equal(crawl.repository.getRescan(eligibleD.id).status, 'done',
      'eligible independent-site rescan at tail of large queue must still run');
  } finally {
    holdInc.resolve();
    await Promise.all([drain, sweep]);
  }

  assert.equal(crawl.repository.listRescanByStatus(['done']).length, rescanCount + 1);
});

test('repeated incremental notifyChange wakes do not rescan blocked rescan backlog while blocking sites stay busy', async (t) => {
  const crawl = setupCrawl(t);
  const round = crawl.rounds.ensureStartupRound();
  for (let artistId = 1; artistId <= 10; artistId++) {
    crawl.scheduler.ensureTask({ roundId: round.id, artistId, scope: 'incremental' });
  }
  const rescanCount = 200;
  for (let artistId = 101; artistId <= 100 + rescanCount; artistId++) {
    crawl.queue.submit(artistId);
  }

  const gates = new Map();
  for (let artistId = 1; artistId <= 10; artistId++) {
    gates.set(`p${artistId}`, Promise.withResolvers());
  }

  let rescanAccountsCalls = 0;
  const engine = createTestEngine(crawl, {
    pixivCapacity: () => 1,
    siteCapacity: () => 1,
    accountsOf(artistId) {
      if (artistId >= 101 && artistId <= 100 + rescanCount) {
        rescanAccountsCalls += 1;
      }
      return [{ platform: 'P', accountUid: `p${artistId}`, first_full_done: 1 }];
    },
    async fetchRecords(_site, uid) {
      if (gates.has(uid)) await gates.get(uid).promise;
      return [];
    },
  });

  const drain = engine.runTasks();
  const sweep = engine.enqueueRescan();
  try {
    for (let i = 0; i < 30; i++) await turn();
    const afterInitialScan = rescanAccountsCalls;

    // Complete 6 incremental tasks one by one while remaining P tasks keep P backlogged.
    for (let artistId = 1; artistId <= 6; artistId++) {
      gates.get(`p${artistId}`).resolve();
      for (let i = 0; i < 8; i++) await turn();
    }

    const extraCallsDuringBacklog = rescanAccountsCalls - afterInitialScan;
    assert.ok(extraCallsDuringBacklog <= 20,
      `expected blocked rescan sweep to skip full rescans while P stays backlogged, got ${extraCallsDuringBacklog} extra accountsOf calls`);
  } finally {
    for (const gate of gates.values()) gate.resolve();
    await Promise.all([drain, sweep]);
  }

  assert.equal(crawl.repository.listRescanByStatus(['done']).length, rescanCount);
});

test('mid-scan live selection and deferred artist wakeup are never missed during chunked rescan sweep', async (t) => {
  const crawl = setupCrawl(t);
  const round = crawl.rounds.ensureStartupRound();
  for (let artistId = 1; artistId <= 5; artistId++) {
    crawl.scheduler.ensureTask({ roundId: round.id, artistId, scope: 'incremental' });
  }
  // 120 blocked P rescans (multi-page) followed by an eligible D artist at the tail
  // that gets selected mid-scan while bucket 0 is yielding.
  for (let artistId = 101; artistId <= 220; artistId++) crawl.queue.submit(artistId);
  const tailD = crawl.queue.submit(500).entry;
  // Also submit rescan for artist 2 whose incremental task finishes before artist 1..5 finish on P.
  const waitingAfterInc = crawl.queue.submit(2).entry;

  const holdP = Promise.withResolvers();
  const holdInc2 = Promise.withResolvers();
  const engine = createTestEngine(crawl, {
    pixivCapacity: () => 1,
    siteCapacity: () => 1,
    accountsOf(artistId) {
      if (artistId === 500) return [{ platform: 'D', accountUid: 'd500', first_full_done: 1 }];
      return [{ platform: 'P', accountUid: `p${artistId}`, first_full_done: 1 }];
    },
    async fetchRecords(site, uid) {
      if (site === 'P') {
        if (uid === 'p2') await holdInc2.promise;
        else await holdP.promise;
      }
      return [];
    },
  });

  const drain = engine.runTasks();
  for (let i = 0; i < 6; i++) await turn();

  // Select artist 500 on the first yield while scanning the 120 blocked P rows.
  setImmediate(() => {
    crawl.db.exec('INSERT OR IGNORE INTO artist_selection VALUES (500)');
  });
  const sweep = engine.enqueueRescan();
  try {
    for (let i = 0; i < 20; i++) await turn();
    assert.equal(crawl.repository.getRescan(tailD.id).status, 'done',
      'artist selected mid-scan must not be skipped when moving from unselected to selected bucket');

    // Finish artist 2 incremental while P still has backlog; artist 2 rescan stays queued until P drains.
    holdInc2.resolve();
    for (let i = 0; i < 10; i++) await turn();
    assert.equal(crawl.repository.getRescan(waitingAfterInc.id).status, 'queued');
  } finally {
    holdInc2.resolve();
    holdP.resolve();
    await Promise.all([drain, sweep]);
  }

  assert.equal(crawl.repository.getRescan(waitingAfterInc.id).status, 'done',
    'rescan unblocked after its own incremental task must still run once site backlog clears');
  assert.equal(crawl.repository.listRescanByStatus(['done']).length, 122);
});

