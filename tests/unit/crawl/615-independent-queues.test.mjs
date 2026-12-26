import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine, yRecord } from './_crawl-fixture.js';
import { setImmediate as turn } from 'node:timers/promises';

for (const block of ['P', 'cover']) {
  test('615 blocked ' + block + ' leaves other sites and catalog requests runnable', async t => {
    const c = setupCrawl(t);
    const roundId = c.rounds.ensureStartupRound().id;
    const add = artistId => c.scheduler.ensureTask({ roundId, artistId, scope: 'incremental' }).task;
    const first = add(1);
    const hold = Promise.withResolvers();
    const started = Promise.withResolvers();
    const seen = [];
    const engine = createTestEngine(c, {
      accountsOf: id => (id === 1 ? ['P','Y'] : ['D','Y']).map(platform => ({ platform, accountUid: String(id) })),
      async fetchRecords(site, uid) {
        seen.push(site + uid);
        if (site === block) { started.resolve(); await hold.promise; }
        return site === 'Y' ? [yRecord(uid)] : [];
      },
      pairs: {
        async cover() { if (block === 'cover') { started.resolve(); await hold.promise; } return { ok: true }; },
        similarity: async () => ({ ok: true }),
      },
    });
    const run = engine.runTasks();
    await started.promise;
    const second = add(2);
    const wake = engine.runTasks();
    try {
      for (let i = 0; i < 10; i++) await turn();
      assert.deepEqual(seen.sort(), ['D2','P1','Y1','Y2']);
      assert.equal(c.repository.getTask(first.id).status, 'running');
      if (block === 'P') assert.equal(c.repository.getTask(second.id).status, 'done');
    } finally {
      hold.resolve();
      await Promise.all([run, wake]);
    }
    assert.equal(c.repository.getTask(first.id).status, 'done');
    assert.equal(c.repository.getTask(second.id).status, 'done');
  });
}

test('615 released Y remains available to lower priority while sibling P waits', async t => {
  const c = setupCrawl(t, { isSelected: id => id === 1 });
  const roundId = c.rounds.ensureStartupRound().id;
  for (const artistId of [1,2]) c.scheduler.ensureTask({roundId,artistId,scope:'incremental'});
  const hold = Promise.withResolvers();
  const seen = [];
  const engine = createTestEngine(c, {
    accountsOf: id => (id === 1 ? ['P','Y'] : ['Y']).map(platform => ({platform,accountUid:String(id)})),
    async fetchRecords(site, uid) {
      if (site === 'P') await hold.promise;
      else seen.push(uid);
      return [];
    },
  });
  const run = engine.runTasks();
  try {
    for (let i = 0; i < 10; i++) await turn();
    assert.deepEqual([...seen], ['1','2']);
  } finally { hold.resolve(); await run; }
});

test('1033 cover ready during similarity is consumed after the pending receipt', async t => {
  const c = setupCrawl(t);
  const roundId = c.rounds.ensureStartupRound().id;
  const {task} = c.scheduler.ensureTask({roundId,artistId:1,scope:'incremental'});
  let ready;
  let count = 0;
  const engine = createTestEngine(c, {
    accountsOf: () => [{platform:'Y', accountUid:'1'}],
    fetchRecords: async () => [yRecord(10)],
    pairs: {
      cover: async () => ({ok:true}),
      async similarity() {
        if (++count === 1) {
          ready = engine.onCoverReady({workId:99});
          return {ok:false,pendingWorks:[99]};
        }
        return {ok:true};
      },
    },
  });
  await engine.executeTask(task);
  await ready;
  assert.equal(count, 2);
  assert.equal(c.repository.listLatestPairReceipts()[0].similarityOk, true);
});

test('615 next catalog on the same site can run while first UID waits for a cover', async t => {
  const c = setupCrawl(t);
  const roundId = c.rounds.ensureStartupRound().id;
  const {task} = c.scheduler.ensureTask({roundId,artistId:1,scope:'incremental'});
  const hold = Promise.withResolvers();
  const seen = [];
  const engine = createTestEngine(c, {
    accountsOf: () => ['1','2'].map(accountUid => ({platform:'Y', accountUid})),
    async fetchRecords(site, uid) { seen.push(uid); return [yRecord(uid)]; },
    pairs: { cover: () => hold.promise, similarity: async () => ({ok:true}) },
  });
  const run = engine.executeTask(task);
  try {
    await turn();
    assert.deepEqual([...seen], ['1','2']);
  } finally { hold.resolve({ok:true}); await run; }
});

test('cover ready for one artist settles immediately while another artist is blocked in similarity', async t => {
  const c = setupCrawl(t);
  const roundId = c.rounds.ensureStartupRound().id;
  const artist1Task = c.scheduler.ensureTask({ roundId, artistId: 1, scope: 'incremental' }).task;
  const artist2Task = c.scheduler.ensureTask({ roundId, artistId: 2, scope: 'incremental' }).task;
  const holdArtist1 = Promise.withResolvers();
  const artist1InSimilarity = Promise.withResolvers();
  let artist2WorkId = null;
  let artist2Attempts = 0;

  const engine = createTestEngine(c, {
    accountsOf: id => [{ platform: 'Y', accountUid: String(id) }],
    fetchRecords: async (_site, uid) => [yRecord(Number(uid) * 100)],
    pairs: {
      cover: async () => ({ ok: true }),
      async similarity({ workId }) {
        const work = c.repository.listWorksByRound(roundId).find(row => row.work_id === workId);
        if (work?.artist_id === 1) {
          artist1InSimilarity.resolve();
          await holdArtist1.promise;
          return { ok: true };
        }
        artist2WorkId = workId;
        artist2Attempts += 1;
        return artist2Attempts === 1 ? { ok: false, pendingWorks: [workId] } : { ok: true };
      },
    },
  });

  await engine.executeTask(artist2Task);
  assert.ok(artist2WorkId !== null);
  assert.equal(
    c.repository.listWorksByRound(roundId).find(row => row.work_id === artist2WorkId)?.release_state,
    'gate_pending',
  );

  const artist1Run = engine.executeTask(artist1Task);
  await artist1InSimilarity.promise;
  try {
    let settled = false;
    const recovery = engine.onCoverReady({ workId: artist2WorkId }).then(() => { settled = true; });
    for (let i = 0; i < 20 && !settled; i += 1) await turn();
    assert.equal(settled, true, 'unrelated artist cover recovery must not wait on another artist');
    await recovery;
    assert.equal(artist2Attempts, 2);
    assert.equal(
      c.repository.listWorksByRound(roundId).find(row => row.work_id === artist2WorkId)?.release_state,
      'released',
    );
  } finally {
    holdArtist1.resolve();
    await artist1Run;
  }
});

test('cover ready without a pending receipt returns immediately even while the same artist is in similarity', async t => {
  const c = setupCrawl(t);
  const roundId = c.rounds.ensureStartupRound().id;
  const { task } = c.scheduler.ensureTask({ roundId, artistId: 1, scope: 'incremental' });
  const hold = Promise.withResolvers();
  const inSimilarity = Promise.withResolvers();
  let calls = 0;

  const engine = createTestEngine(c, {
    accountsOf: () => [{ platform: 'Y', accountUid: '1' }],
    fetchRecords: async () => [yRecord(50)],
    pairs: {
      cover: async () => ({ ok: true }),
      async similarity() {
        calls += 1;
        if (calls === 1) {
          inSimilarity.resolve();
          await hold.promise;
          return { ok: false, pendingWorks: [999] };
        }
        return { ok: true };
      },
    },
  });

  const run = engine.executeTask(task);
  await inSimilarity.promise;
  try {
    let returned = false;
    const ready = engine.onCoverReady({ workId: 999 }).then(() => { returned = true; });
    for (let i = 0; i < 10 && !returned; i += 1) await turn();
    assert.equal(returned, true, 'cover ready with no persisted pending receipt must not wait behind active similarity');
    await ready;
  } finally {
    hold.resolve();
    await run;
  }
  assert.equal(calls, 2, 'in-flight similarity must still retry once its awaited cover arrived during execution');
  assert.equal(c.repository.listLatestPairReceipts()[0].similarityOk, true);
});

test('burst and duplicate onCoverReady signals for the same task/source coalesce into a single recovery pass', async t => {
  const c = setupCrawl(t);
  const roundId = c.rounds.ensureStartupRound().id;
  const { task } = c.scheduler.ensureTask({ roundId, artistId: 1, scope: 'incremental' });
  const holdBlocker = Promise.withResolvers();
  const blockerEntered = Promise.withResolvers();
  let callsA = 0;
  let callsB = 0;
  let workA = null;

  const engine = createTestEngine(c, {
    accountsOf: () => [{ platform: 'Y', accountUid: '1' }],
    fetchRecords: async () => [yRecord(101), yRecord(102)],
    pairs: {
      cover: async () => ({ ok: true }),
      async similarity({ workId, sourcePid }) {
        if (sourcePid === '101') {
          workA = workId;
          callsA += 1;
          return { ok: false, pendingWorks: [901, 902, 903] };
        }
        callsB += 1;
        blockerEntered.resolve();
        await holdBlocker.promise;
        return { ok: true };
      },
    },
  });

  const run = engine.executeTask(task);
  await blockerEntered.promise;
  assert.ok(workA !== null);

  // Fire duplicate and burst cover-ready signals for awaited covers while serializePair(task/Y) is busy.
  const r1 = engine.onCoverReady({ workId: 901 });
  const r2 = engine.onCoverReady({ workId: 901 });
  const r3 = engine.onCoverReady({ workId: 902 });

  holdBlocker.resolve();
  await Promise.all([run, r1, r2, r3]);

  assert.equal(callsB, 1);
  assert.equal(callsA, 2, `expected coalesced single retry for work 101, got ${callsA} total similarity calls`);
});
