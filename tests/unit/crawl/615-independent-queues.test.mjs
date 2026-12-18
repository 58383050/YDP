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
