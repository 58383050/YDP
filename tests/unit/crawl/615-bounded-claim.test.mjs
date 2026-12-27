import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl } from './_crawl-fixture.js';
import { createTaskDrain } from '../../../src/server/crawl/task-drain.js';
import { createScheduler } from '../../../src/server/crawl/scheduler.js';

test('615 a saturated site is not reparsed on unrelated completions and resumes upon release', async context => {
  const { repository, rounds, scheduler, clock } = setupCrawl(context);
  const roundId = rounds.ensureStartupRound().id;
  for (let artistId = 1; artistId <= 7; artistId++) {
    repository.createTask({ roundId, artistId, tier: 1, scope: 'incremental', now: clock() });
  }
  const held = Promise.withResolvers();
  const starts = [];
  let checks = 0;
  let beforeRelease;
  const drain = createTaskDrain({ repository, scheduler, waitingForPort: new Set(),
    publishing: { promoteSettledArtists() {} }, isImportPending: () => false,
    accountsOf(artistId) {
      if (artistId === 4) checks++;
      return [{ platform: artistId <= 4 ? 'D' : 'Y', accountUid: String(artistId) }];
    },
    async executeTask(task) {
      starts.push(task.id);
      if (task.id < 4) await held.promise;
      if (task.id === 7) {
        beforeRelease = checks;
        held.resolve();
      }
      scheduler.complete(task.id);
    },
  });
  await drain();
  assert.deepEqual(starts, [1, 2, 3, 5, 6, 7, 4]);
  assert.equal(beforeRelease, 1);
});

test('615 queue pages and per-artist candidate reads use bounded index searches', context => {
  const { db, repository } = setupCrawl(context);
  const prepare = db.prepare.bind(db);
  const plans = [];
  db.prepare = sql => {
    const statement = prepare(sql);
    return { all(...args) {
      plans.push(prepare(`EXPLAIN QUERY PLAN ${sql}`).all(...args).map(row => row.detail).join(' '));
      return statement.all(...args);
    } };
  };
  repository.claimPage(3, 500, 32);
  repository.listWorksByState(1, ['candidate'], 582);
  assert.match(plans[0], /tier=\? AND (id|rowid)>\?/);
  assert.match(plans[1], /artist_id=\?/);
});

test('615 a blocked queue yields and reaches the last free site without loading all task bodies', async context => {
  const { repository, rounds, clock } = setupCrawl(context);
  const roundId = rounds.ensureStartupRound().id;
  for (let artistId = 1; artistId <= 1977; artistId++) {
    repository.createTask({ roundId, artistId, tier: 3, scope: 'incremental', now: clock() });
  }
  const selected = new Set([1976]);
  const scheduler = createScheduler({ repository, clock, selectionSnapshot: () => selected });
  repository.updateTask(1976, { status: 'yielding' });
  const list = repository.listTasksByStatus;
  let fullReads = 0;
  repository.listTasksByStatus = statuses => {
    if (statuses.includes('queued')) fullReads++;
    return list(statuses);
  };
  const visits = [];
  const starts = [];
  const drain = createTaskDrain({ repository, scheduler, waitingForPort: new Set(),
    publishing: { promoteSettledArtists() {} }, isImportPending: () => false,
    siteCapacity: site => Number(site === 'Y'),
    accountsOf(artistId) {
      visits.push(artistId);
      return [{ platform: artistId === 1977 ? 'Y' : 'D', accountUid: String(artistId) }];
    },
    async executeTask(task) { starts.push(task.id); scheduler.complete(task.id); },
  });
  const heartbeat = new Promise(resolve => setImmediate(() => resolve(visits.length)));
  await drain();
  assert.deepEqual(starts, [1977]);
  assert.ok(await heartbeat < 1977);
  assert.equal(visits[0], 1976);
  assert.equal(fullReads, 0);
});
