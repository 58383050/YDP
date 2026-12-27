import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as turn } from 'node:timers/promises';
import { setupCrawl, createTestEngine, yRecord } from '../../unit/crawl/_crawl-fixture.js';

function manualClock(start = 1700000000000) {
  let now = start;
  const clock = () => (now += 1);
  clock.advance = (ms) => { now += ms; };
  clock.now = () => now;
  return clock;
}

test('SUP-05 a selected artist can start during the next slow cover after a record boundary', async t => {
  const crawl = setupCrawl(t, { isSelected: id => id === 2 });
  const roundId = crawl.rounds.ensureStartupRound().id;
  const submit = artistId => crawl.scheduler.ensureTask({ roundId, artistId, scope: 'incremental' }).task;
  submit(1);
  const hold = Promise.withResolvers();
  const covers = [];
  const engine = createTestEngine(crawl, {
    accountsOf: id => [{ platform: 'Y', accountUid: String(id) }],
    fetchRecords: async (_, uid) => uid === '1' ? [yRecord(10), yRecord(11)] : [yRecord(20)],
    pairs: {
      findRecord: () => null,
      async cover(ref) {
        covers.push(ref.sourcePid);
        if (ref.sourcePid === '11') await hold.promise;
        return { ok: true };
      },
      similarity: async () => ({ ok: true }),
    },
  });
  const drain = engine.runTasks();
  try {
    await t.waitFor(() => assert.deepEqual(covers, ['10', '11']));
    const selected = submit(2);
    engine.runTasks();
    await t.waitFor(() => assert.equal(crawl.repository.getTask(selected.id).status, 'done'));
  } finally {
    hold.resolve();
    await drain;
  }
  assert.deepEqual(covers, ['10', '11', '20']);
});

test('1a. enqueueRescan bounds concurrent running rescans instead of claiming all queued rows at once', async (t) => {
  const crawl = setupCrawl(t);
  for (let artistId = 1; artistId <= 10; artistId++) crawl.queue.submit(artistId);
  const gate = Promise.withResolvers();
  let peakInFlight = 0;
  let inFlight = 0;
  const engine = createTestEngine(crawl, {
    accountsOf: (artistId) => [{ platform: 'Y', accountUid: `u${artistId}`, firstFullDone: 1 }],
    fetchRecords: async () => {
      inFlight += 1;
      peakInFlight = Math.max(peakInFlight, inFlight);
      await gate.promise;
      inFlight -= 1;
      return [];
    },
  });

  const run = engine.enqueueRescan();
  try {
    for (let i = 0; i < 15; i++) await turn();
    const runningEntries = crawl.repository.listRescanByStatus(['running']);
    const queuedEntries = crawl.repository.listRescanByStatus(['queued']);
    assert.ok(runningEntries.length >= 1 && runningEntries.length <= 3,
      `expected bounded running rescans (1..3), got ${runningEntries.length}`);
    assert.ok(queuedEntries.length >= 7,
      `expected remaining rescans to stay queued (>=7), got ${queuedEntries.length}`);
    assert.ok(peakInFlight <= 3, `expected peak in-flight <= 3, got ${peakInFlight}`);
  } finally {
    gate.resolve();
    await run;
  }

  assert.equal(crawl.repository.listRescanByStatus(['done']).length, 10);
  assert.equal(crawl.repository.listRescanByStatus(['running']).length, 0);
});

test('1b. incremental tasks have priority over background full-rescan on the same site, while free sites still run', async (t) => {
  const crawl = setupCrawl(t);
  const round = crawl.rounds.ensureStartupRound();
  for (let artistId = 1; artistId <= 4; artistId++) {
    crawl.scheduler.ensureTask({ roundId: round.id, artistId, scope: 'incremental' });
  }
  for (let artistId = 11; artistId <= 13; artistId++) crawl.queue.submit(artistId);
  const independentRescan = crawl.queue.submit(20).entry;

  const holdInc = Promise.withResolvers();
  const started = [];
  const engine = createTestEngine(crawl, {
    accountsOf: (artistId) => [{
      platform: artistId === 20 ? 'D' : 'Y',
      accountUid: `u${artistId}`,
      firstFullDone: 1,
    }],
    fetchRecords: async (_site, uid) => {
      started.push(uid);
      if (['u1', 'u2', 'u3'].includes(uid)) await holdInc.promise;
      return [];
    },
  });

  const running = Promise.all([engine.runTasks(), engine.enqueueRescan()]);
  try {
    for (let i = 0; i < 12; i++) await turn();
    assert.equal(crawl.repository.getRescan(independentRescan.id).status, 'done',
      'independent site D rescan should still use free site quota');
    const yRescansRunning = crawl.repository.listRescanByStatus(['running', 'done'])
      .filter((row) => row.artist_id >= 11 && row.artist_id <= 13);
    assert.equal(yRescansRunning.length, 0,
      `background full-rescan on Y must defer while Y incremental backlog is active, got ${yRescansRunning.length}`);
  } finally {
    holdInc.resolve();
    await running;
  }

  const firstRescanIdx = Math.min(...['u11', 'u12', 'u13'].map((u) => started.indexOf(u)));
  const lastIncIdx = Math.max(...['u1', 'u2', 'u3', 'u4'].map((u) => started.indexOf(u)));
  assert.ok(lastIncIdx < firstRescanIdx,
    `all Y incremental tasks should start before Y background rescans: ${JSON.stringify(started)}`);
  assert.equal(crawl.repository.listRescanByStatus(['done']).length, 4);
});

test('1c. multi-site rescan runs free sites immediately while another site is backlogged, then resumes only the deferred site', async (t) => {
  const crawl = setupCrawl(t);
  const round = crawl.rounds.ensureStartupRound();
  for (let artistId = 1; artistId <= 4; artistId++) {
    crawl.scheduler.ensureTask({ roundId: round.id, artistId, scope: 'incremental' });
  }
  const mixed = crawl.queue.submit(20).entry;

  const holdInc = Promise.withResolvers();
  const fetched = [];
  const engine = createTestEngine(crawl, {
    pixivCapacity: () => 1,
    siteCapacity: () => 1,
    accountsOf: (artistId) => artistId === 20
      ? [
        { platform: 'P', accountUid: 'p20', first_full_done: 1 },
        { platform: 'D', accountUid: 'd20', first_full_done: 1 },
        { platform: 'Y', accountUid: 'y20', first_full_done: 1 },
      ]
      : [{ platform: 'P', accountUid: `p${artistId}`, first_full_done: 1 }],
    fetchRecords: async (site, uid) => {
      fetched.push(`${site}:${uid}`);
      if (site === 'P' && uid !== 'p20') await holdInc.promise;
      return [];
    },
  });

  const running = Promise.all([engine.runTasks(), engine.enqueueRescan()]);
  try {
    for (let i = 0; i < 15; i++) await turn();
    assert.ok(fetched.includes('D:d20') && fetched.includes('Y:y20'),
      `free sites D/Y of mixed rescan artist must run while P is backlogged: ${JSON.stringify(fetched)}`);
    assert.ok(!fetched.includes('P:p20'),
      `backlogged site P must remain deferred while P incremental backlog is active: ${JSON.stringify(fetched)}`);
    assert.equal(crawl.repository.getRescan(mixed.id).status, 'queued',
      'partial-site rescan must return to queued until deferred P finishes');
  } finally {
    holdInc.resolve();
    await running;
  }

  assert.equal(crawl.repository.getRescan(mixed.id).status, 'done');
  assert.equal(fetched.filter((item) => item === 'D:d20').length, 1, 'D must not be refetched on resume');
  assert.equal(fetched.filter((item) => item === 'Y:y20').length, 1, 'Y must not be refetched on resume');
  assert.equal(fetched.filter((item) => item === 'P:p20').length, 1, 'deferred P must run once unblocked');
});

test('1d. finishing a fast site on an active rescan releases that site slot immediately while slow sites continue', async (t) => {
  const crawl = setupCrawl(t);
  for (let artistId = 1; artistId <= 4; artistId++) crawl.queue.submit(artistId);

  const holdP = Promise.withResolvers();
  const fetchedD = [];
  const engine = createTestEngine(crawl, {
    pixivCapacity: () => 1,
    siteCapacity: () => 1,
    accountsOf: (artistId) => artistId <= 3
      ? [
        { platform: 'P', accountUid: `p${artistId}`, first_full_done: 1 },
        { platform: 'D', accountUid: `d${artistId}`, first_full_done: 1 },
      ]
      : [{ platform: 'D', accountUid: `d${artistId}`, first_full_done: 1 }],
    fetchRecords: async (site, uid) => {
      if (site === 'P') await holdP.promise;
      if (site === 'D') fetchedD.push(uid);
      return [];
    },
  });

  const run = engine.enqueueRescan();
  try {
    for (let i = 0; i < 20; i++) await turn();
    assert.deepEqual(fetchedD.sort(), ['d1', 'd2', 'd3', 'd4'],
      `artist 4 on D must run immediately after artists 1..3 finish D even while P stays in flight: ${JSON.stringify(fetchedD)}`);
    assert.equal(crawl.repository.listRescanByStatus(['done']).length, 1,
      'D-only artist 4 should complete while P-bearing artists 1..3 remain in flight');
  } finally {
    holdP.resolve();
    await run;
  }

  assert.equal(crawl.repository.listRescanByStatus(['done']).length, 4);
});

test('2. claimPage excludes full-rescan tasks so normal task-drain does not steal rescan work', async (t) => {
  const crawl = setupCrawl(t);
  const rescanRound = crawl.rounds.openRescanRound();
  const rescanTask = crawl.repository.createTask({
    roundId: rescanRound.id, artistId: 1, tier: 1, scope: 'full_history', now: crawl.clock(),
  });
  const incRound = crawl.rounds.ensureStartupRound();
  const incTask = crawl.repository.createTask({
    roundId: incRound.id, artistId: 2, tier: 3, scope: 'incremental', now: crawl.clock(),
  });

  assert.deepEqual(crawl.repository.claimPage(1, 0, 32), [],
    'claimPage must not return tasks belonging to full-rescan rounds');

  const visited = [];
  const engine = createTestEngine(crawl, {
    accountsOf: (artistId) => [{ platform: 'Y', accountUid: `u${artistId}`, firstFullDone: 1 }],
    fetchRecords: async (_site, uid) => {
      visited.push(uid);
      return [];
    },
  });

  await engine.runTasks();
  assert.deepEqual(visited, ['u2'], 'normal task-drain must only execute incremental tasks');
  assert.equal(crawl.repository.getTask(incTask.id).status, 'done');
  assert.equal(crawl.repository.getTask(rescanTask.id).status, 'queued',
    'full-rescan task must remain queued when only normal task-drain runs');
});

test('3a. running task progress writes refresh updated_at heartbeat', async (t) => {
  const clock = manualClock();
  const crawl = setupCrawl(t, { clock });
  const round = crawl.rounds.ensureStartupRound();
  const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  const observedUpdatedAt = [];
  const engine = createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'u1', firstFullDone: 1 }],
    fetchRecords: async () => [yRecord(101), yRecord(102), yRecord(103)],
    pairs: {
      findRecord: () => null,
      cover: async () => {
        clock.advance(5000);
        observedUpdatedAt.push(crawl.repository.getTask(task.id).updated_at);
        return { ok: true };
      },
      similarity: async () => ({ ok: true }),
    },
  });

  await engine.runTasks();
  assert.equal(observedUpdatedAt.length, 3);
  assert.ok(observedUpdatedAt[1] > observedUpdatedAt[0],
    `expected updated_at to advance between records: ${JSON.stringify(observedUpdatedAt)}`);
  assert.ok(observedUpdatedAt[2] > observedUpdatedAt[1],
    `expected updated_at to advance on each progress persist: ${JSON.stringify(observedUpdatedAt)}`);
});

test('3b. same-artist task advances before zombie timeout and orphan rescan recovery', async (t) => {
  const clock = manualClock();
  const crawl = setupCrawl(t, { clock });
  const round = crawl.rounds.ensureStartupRound();
  const hungTask = crawl.repository.createTask({
    roundId: round.id, artistId: 1, tier: 1, scope: 'incremental', now: clock(),
  });
  const blockedTask = crawl.repository.createTask({
    roundId: round.id, artistId: 1, tier: 1, scope: 'incremental', now: clock(),
  });
  const orphanRescan = crawl.queue.submit(2).entry;
  crawl.repository.updateRescan(orphanRescan.id, { status: 'running', now: clock() });

  const hung = Promise.withResolvers();
  let calls = 0;
  const engine = createTestEngine(crawl, {
    runningTimeoutMs: 60_000,
    accountsOf: (artistId) => [{ platform: 'Y', accountUid: `u${artistId}`, firstFullDone: 1 }],
    fetchRecords: async (_site, uid) => {
      calls += 1;
      if (uid === 'u1' && calls === 1) {
        await hung.promise;
        return [];
      }
      return [];
    },
  });

  const drain = engine.runTasks();
  try {
    for (let i = 0; i < 6; i++) await turn();
    assert.equal(crawl.repository.getTask(hungTask.id).status, 'running');
    assert.equal(crawl.repository.getTask(blockedTask.id).status, 'done');

    // Advance past runningTimeoutMs and wake drain to trigger zombie reclamation.
    clock.advance(61_000);
    await engine.runTasks();

    const reaped = crawl.repository.getTask(hungTask.id);
    assert.notEqual(reaped.status, 'running', 'zombie task must no longer stay running');
    const timeoutEvent = crawl.repository.listTaskEvents(hungTask.id)
      .find((e) => e.kind === 'failure' && e.detail?.reason === 'running_timeout');
    assert.ok(timeoutEvent, 'zombie reclamation must record a running_timeout failure event');
    assert.equal(crawl.repository.getTask(blockedTask.id).status, 'done',
      'reaping zombie task must preserve completed sibling');
    assert.equal(crawl.repository.getRescan(orphanRescan.id).status, 'queued',
      'stale orphaned running rescan_queue row must be reclaimed back to queued');
  } finally {
    // Even if the hung promise resolves much later, it must not resurrect/corrupt reaped state.
    hung.resolve();
    await drain;
    await turn();
  }
});

test('3c. late resolution of a reaped zombie attempt cannot overwrite task status or block queued rescans', async (t) => {
  const clock = manualClock();
  const crawl = setupCrawl(t, { clock });
  const round = crawl.rounds.ensureStartupRound();
  const hungTask = crawl.repository.createTask({
    roundId: round.id, artistId: 1, tier: 1, scope: 'incremental', now: clock(),
  });
  const hung = Promise.withResolvers();
  const engine = createTestEngine(crawl, {
    runningTimeoutMs: 60_000,
    maxAutoRetries: 1,
    accountsOf: () => [{ platform: 'Y', accountUid: 'u1', firstFullDone: 1 }],
    fetchRecords: async () => {
      await hung.promise;
      return [yRecord(501)];
    },
  });

  const drain = engine.runTasks();
  for (let i = 0; i < 6; i++) await turn();
  assert.equal(crawl.repository.getTask(hungTask.id).status, 'running');

  clock.advance(61_000);
  await engine.runTasks();
  await drain;

  assert.equal(crawl.repository.getTask(hungTask.id).status, 'failed_retryable');
  assert.equal(crawl.repository.getTask(hungTask.id).fail_count, 1);

  // Now the old hung promise resolves late with records — must be ignored by stale guard.
  hung.resolve();
  for (let i = 0; i < 6; i++) await turn();
  assert.equal(crawl.repository.getTask(hungTask.id).status, 'failed_retryable',
    'late-resolving reaped zombie must not flip task back to done');
  assert.equal(crawl.repository.listWorksByRound(round.id).length, 0,
    'late-resolving reaped zombie must not admit records');
});

test('4a. failed_retryable enforces exponential backoff cooldown and stops after maxAutoRetries', async (t) => {
  const clock = manualClock();
  const crawl = setupCrawl(t, { clock });
  const round = crawl.rounds.ensureStartupRound();
  const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });

  const engine = createTestEngine(crawl, {
    retryBaseBackoffMs: 30_000,
    maxAutoRetries: 5,
    accountsOf: () => [{ platform: 'Y', accountUid: 'u1', firstFullDone: 1 }],
    fetchRecords: async () => { throw Object.assign(new Error('upstream_down'), { outcome: 'timeout' }); },
  });

  // First two wakes reach fail_count=3 (preserving immediate initial retries).
  await engine.runTasks();
  assert.equal(crawl.repository.getTask(task.id).fail_count, 2);
  await engine.runTasks();
  assert.equal(crawl.repository.getTask(task.id).fail_count, 3);

  // Within 30s cooldown: must NOT retry.
  clock.advance(10_000);
  await engine.runTasks();
  assert.equal(crawl.repository.getTask(task.id).fail_count, 3,
    'must not retry before backoff cooldown expires');

  // After 30s cooldown: retries once (fail_count -> 4).
  clock.advance(25_000);
  await engine.runTasks();
  assert.equal(crawl.repository.getTask(task.id).fail_count, 4);

  // Exponential backoff for fail_count=4 is 60s: 30s is still too early.
  clock.advance(30_000);
  await engine.runTasks();
  assert.equal(crawl.repository.getTask(task.id).fail_count, 4,
    'exponential backoff must double to 60s at fail_count=4');

  // After 60s: retries once and hits maxAutoRetries=5.
  clock.advance(35_000);
  await engine.runTasks();
  assert.equal(crawl.repository.getTask(task.id).fail_count, 5);

  // Even after 24h, auto-retry must stop at maxAutoRetries while leaving round open.
  clock.advance(24 * 60 * 60 * 1000);
  await engine.runTasks();
  assert.equal(crawl.repository.getTask(task.id).fail_count, 5,
    'auto-retry must stop once maxAutoRetries is reached');
  assert.equal(crawl.repository.getTask(task.id).status, 'failed_retryable');
  assert.notEqual(crawl.repository.getRound(round.id).status, 'closed');
});

test('4b. failed_retryable can retry after cooldown even while another task keeps active.size > 0', async (t) => {
  const clock = manualClock();
  const crawl = setupCrawl(t, { clock });
  const round = crawl.rounds.ensureStartupRound();
  const flaky = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' }).task;
  crawl.scheduler.ensureTask({ roundId: round.id, artistId: 2, scope: 'incremental' });

  const holdPeer = Promise.withResolvers();
  let failFlaky = true;
  const engine = createTestEngine(crawl, {
    retryBaseBackoffMs: 30_000,
    maxAutoRetries: 5,
    accountsOf: (artistId) => [{ platform: artistId === 1 ? 'Y' : 'D', accountUid: `u${artistId}`, firstFullDone: 1 }],
    fetchRecords: async (_site, uid) => {
      if (uid === 'u2') {
        await holdPeer.promise;
        return [];
      }
      if (failFlaky) throw new Error('temporary_outage');
      return [];
    },
  });

  const drain = engine.runTasks();
  try {
    for (let i = 0; i < 10; i++) await turn();
    assert.equal(crawl.repository.getTask(flaky.id).status, 'failed_retryable');
    assert.equal(crawl.repository.getTask(flaky.id).fail_count, 2);

    // Flaky recovers while peer task on D is still running (active.size > 0).
    failFlaky = false;
    clock.advance(35_000);
    void engine.runTasks();
    for (let i = 0; i < 10; i++) await turn();

    assert.equal(crawl.repository.getTask(flaky.id).status, 'done',
      'failed_retryable must retry after cooldown without waiting for active.size to reach 0');
  } finally {
    holdPeer.resolve();
    await drain;
  }
});
