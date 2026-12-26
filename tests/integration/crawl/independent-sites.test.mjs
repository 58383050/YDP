import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as turn } from 'node:timers/promises';
import { setupCrawl, createTestEngine, yRecord } from '../../unit/crawl/_crawl-fixture.js';

function incremental(c) {
  return c.scheduler.ensureTask({
    artistId: 7, roundId: c.rounds.ensureStartupRound().id, scope: 'incremental',
  }).task;
}

const accountsOf = () => ['Y', 'D'].map(platform => ({ platform, accountUid: '7' }));

test('619/626 same artist rescan reaches D while incremental Y is held', async t => {
  const c = setupCrawl(t);
  const task = incremental(c);
  const hold = Promise.withResolvers();
  const visits = [];
  const engine = createTestEngine(c, {
    accountsOf,
    async fetchRecords(site) {
      visits.push(site);
      if (site === 'Y' && visits.filter(value => value === 'Y').length === 1) await hold.promise;
      return [];
    },
  });
  const drain = engine.runTasks();
  await turn();
  const { entry } = c.queue.submit(7);
  const sweep = engine.enqueueRescan();
  try {
    await turn();
    assert.equal(visits.filter(site => site === 'D').length, 2);
    assert.equal(c.repository.getTask(task.id).status, 'running');
    assert.equal(c.repository.getTask(task.id).scope, 'incremental');
    assert.equal(c.repository.getRescan(entry.id).status, 'done');
  } finally {
    hold.resolve();
    await Promise.all([drain, sweep]);
  }
  assert.equal(c.repository.getTask(task.id).status, 'done');
});

for (const kind of ['incremental', 'rescan']) {
  test('628 ' + kind + ' resumes D exactly once before slow Y finishes', async t => {
    const c = setupCrawl(t);
    const rescan = kind === 'rescan';
    const row = rescan ? c.queue.submit(7).entry : incremental(c);
    const hold = Promise.withResolvers();
    let capacity = 0;
    const visits = [];
    const engine = createTestEngine(c, {
      accountsOf,
      siteCapacity: site => site === 'D' ? capacity : 1,
      async fetchRecords(site) {
        visits.push(site);
        if (site === 'Y') await hold.promise;
        return [];
      },
    });
    const start = () => rescan ? engine.enqueueRescan() : engine.runTasks();
    const running = start();
    try {
      await turn();
      assert.deepEqual(visits, ['Y']);
      const waiting = engine.hasPortWaiters();
      capacity = 1;
      start();
      start();
      await turn();
      assert.deepEqual([...visits], ['Y', 'D']);
      assert.equal(waiting, true);
    } finally {
      hold.resolve();
      await running;
    }
    assert.equal(engine.hasPortWaiters(), false);
    assert.deepEqual([...visits], ['Y', 'D']);
    assert.equal((rescan ? c.repository.getRescan(row.id) : c.repository.getTask(row.id)).status, 'done');
  });
}

test('632 rescan retries only the failed site', async t => {
  const c = setupCrawl(t);
  const { entry } = c.queue.submit(7);
  const visits = [];
  const engine = createTestEngine(c, {
    accountsOf,
    async fetchRecords(site) {
      visits.push(site);
      if (site === 'D' && visits.filter(value => value === 'D').length === 1) throw Error('temporary');
      return [];
    },
  });
  await engine.enqueueRescan();
  assert.equal(c.repository.getRescan(entry.id).status, 'done');
  assert.deepEqual([...visits].sort(), ['D', 'D', 'Y']);
});

test('628 queued rescan is still discoverable when its last unavailable port becomes ready', async t => {
  const c = setupCrawl(t);
  const entry = c.queue.submit(7).entry;
  let capacity = 0;
  const sites = ['P', 'Y', 'D', 'G', 'R34', 'TWITTER', 'BILIBILI'];
  const seen = [];
  const engine = createTestEngine(c, {
    accountsOf: () => sites.map(platform => ({ platform, accountUid: '7' })),
    siteCapacity: () => capacity,
    pixivCapacity: () => capacity,
    async fetchRecords(site) { seen.push(site); return []; },
  });
  await engine.enqueueRescan();
  assert.deepEqual(seen, []);
  capacity = 1;
  assert.equal(engine.hasPortWaiters(), true);
  await engine.enqueueRescan();
  assert.deepEqual(seen.sort(), [...sites].sort());
  assert.equal(c.repository.getRescan(entry.id).status, 'done');
  assert.equal(engine.hasPortWaiters(), false);
});

test('628 unavailable P after admission resumes on wake during slow Y', async t => {
  const c = setupCrawl(t);
  incremental(c);
  const hold = Promise.withResolvers();
  let attempts = 0;
  const engine = createTestEngine(c, {
    accountsOf: () => ['Y', 'P'].map(platform => ({ platform, accountUid: '7' })),
    pixivCapacity: () => 1,
    async fetchRecords(site) {
      if (site === 'Y') await hold.promise;
      else if (++attempts === 1) {
        throw Object.assign(Error('port lost'), { outcome: 'no_eligible_port', listReached: false });
      }
      return [];
    },
  });
  const running = engine.runTasks();
  try {
    await turn();
    assert.equal(attempts, 1);
    assert.equal(engine.hasPortWaiters(), true);
    engine.runTasks();
    await turn();
    assert.equal(attempts, 2);
  } finally {
    hold.resolve();
    await running;
  }
  assert.equal(engine.hasPortWaiters(), false);
});

test('631 slow D covers release catalog slots before the fourth rescan', async t => {
  const c = setupCrawl(t);
  const hold = Promise.withResolvers();
  const visits = [];
  let covers = 0;
  for (const id of [1, 2, 3, 4]) c.queue.submit(id);
  const engine = createTestEngine(c, {
    accountsOf: id => [{ platform: 'D', accountUid: String(id) }],
    async fetchRecords(site, uid) {
      visits.push(uid);
      return [{ source: site, sourcePid: uid, contentKey: 'd-' + uid, resolution: '800x600',
        originUrl: 'https://example.invalid/' + uid }];
    },
    pairs: {
      findRecord: () => null,
      async cover() { covers++; await hold.promise; return { ok: true }; },
      async similarity() { return { ok: true }; },
    },
  });
  const running = engine.enqueueRescan();
  try {
    for (let i = 0; i < 8; i++) await turn();
    assert.ok(covers >= 3);
    assert.deepEqual([...visits], ['1', '2', '3', '4']);
  } finally {
    hold.resolve();
    await running;
  }
  assert.equal(c.repository.listRescanByStatus(['done']).length, 4);
});

test('615 exhausted Y retries do not disable a recovering D port', async t => {
  const c = setupCrawl(t);
  const task = incremental(c);
  const visits = [];
  let capacity = 0;
  const engine = createTestEngine(c, {
    accountsOf, maxAutoRetries: 1,
    siteCapacity: site => site === 'D' ? capacity : 1,
    async fetchRecords(site) {
      visits.push(site);
      if (site === 'Y') throw Error('unavailable');
      return [];
    },
  });
  await engine.runTasks();
  assert.deepEqual(visits, ['Y']);
  capacity = 1;
  await engine.runTasks();
  assert.deepEqual([...visits], ['Y', 'D']);
  const failed = c.repository.getTask(task.id);
  assert.equal(failed.status, 'failed_retryable');
  assert.equal(failed.fail_count, 1);
  await engine.runTasks();
  assert.deepEqual([...visits], ['Y', 'D']);
});

test('619/628 restart recovers both rounds without fetching completed rescan sites again', async t => {
  const c = setupCrawl(t);
  const { entry } = c.queue.submit(7);
  const seen = [];
  const engine = createTestEngine(c, {
    accountsOf,
    siteCapacity: site => site === 'Y' ? 1 : 0,
    async fetchRecords(site) { seen.push(site); return []; },
  });
  await engine.enqueueRescan();
  assert.deepEqual(seen, ['Y']);
  assert.equal(c.queue.submit(7).entry.id, entry.id);
  c.repository.claimNextRescan();
  const task = incremental(c);
  assert.equal(incremental(c).id, task.id);
  c.scheduler.claimNext();
  c.scheduler.recover();
  c.queue.recover();
  const restarted = createTestEngine(c, {
    accountsOf,
    async fetchRecords(site) { seen.push(site); return []; },
  });
  await restarted.enqueueRescan();
  assert.deepEqual(seen, ['Y', 'D']);
  assert.equal(c.repository.getRescan(entry.id).status, 'done');
  assert.equal(c.repository.getTask(task.id).status, 'queued');
  await restarted.runTasks();
  assert.equal(c.repository.getTask(task.id).status, 'done');
  assert.deepEqual(seen.slice(2).sort(), ['D', 'Y']);
});

test('631 a freed D slot admits a deferred D catalog during the same artist slow Y', async t => {
  const c = setupCrawl(t);
  const holdD = Promise.withResolvers();
  const holdY = Promise.withResolvers();
  const seen = [];
  const engine = createTestEngine(c, {
    accountsOf: id => (id === 4 ? ['Y', 'D'] : ['D']).map(platform => ({ platform, accountUid: String(id) })),
    async fetchRecords(site, uid) {
      seen.push(site + uid);
      if (site === 'Y') await holdY.promise;
      else if (uid !== '4') await holdD.promise;
      return [];
    },
  });
  for (let id = 1; id <= 4; id++) c.queue.submit(id);
  const sweep = engine.enqueueRescan();
  try {
    for (let i = 0; i < 6; i++) await turn();
    assert.deepEqual([...seen], ['D1', 'D2', 'D3', 'Y4']);
    holdD.resolve();
    for (let i = 0; i < 4; i++) await turn();
    assert.deepEqual([...seen], ['D1', 'D2', 'D3', 'Y4', 'D4']);
  } finally {
    holdD.resolve();
    holdY.resolve();
    await sweep;
  }
  assert.equal(c.repository.listRescanByStatus(['done']).length, 4);
});

test('637 a slow recovery cover cannot swallow a new incremental wake', async t => {
  const c = setupCrawl(t);
  const hold = Promise.withResolvers();
  let covers = 0;
  const engine = createTestEngine(c, {
    accountsOf: id => [{ platform: id === 7 ? 'Y' : 'D', accountUid: String(id) }],
    async fetchRecords(site) { return site === 'Y' ? [yRecord(701)] : []; },
    pairs: {
      findRecord: () => null,
      async cover() {
        if (++covers === 1) return { ok: false, pending: true };
        await hold.promise;
        return { ok: true };
      },
      async similarity() { return { ok: true }; },
    },
  });
  const first = incremental(c);
  await engine.runTasks();
  const recovery = engine.runTasks();
  try {
    for (let i = 0; i < 6 && covers < 2; i++) await turn();
    assert.equal(covers, 2);
    const { task } = c.scheduler.ensureTask({ roundId: first.round_id, artistId: 8, scope: 'incremental' });
    engine.runTasks();
    for (let i = 0; i < 4; i++) await turn();
    assert.equal(c.repository.getTask(task.id).status, 'done');
  } finally {
    hold.resolve();
    await recovery;
  }
});
