import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as turn } from 'node:timers/promises';
import { setupCrawl } from '../../unit/crawl/_crawl-fixture.js';
import { createEngine } from '../../../src/server/crawl/engine.js';

function makeEngine(crawl, { fetchRecords, accountsOf, pixivCapacity, siteCapacity = () => 1 }) {
  return createEngine({
    repository: crawl.repository,
    rounds: crawl.rounds,
    scheduler: crawl.scheduler,
    gates: crawl.gates,
    admission: crawl.admission,
    fetchRecords,
    authorization: async () => ({ accountUid: 'auth-1', detailAccountUids: null }),
    pixivCapacity,
    siteCapacity,
    accountsOf,
    pairs: {
      findRecord: () => null,
      cover: async () => ({ ok: true }),
      similarity: async () => ({ ok: true }),
    },
    clock: crawl.clock,
    isImportPending: () => false,
  });
}

function multisiteAccounts(artistId) {
  if (artistId === 1) {
    return [
      { id: 11, platform: 'Y', accountUid: 'y1', status: 'active' },
      { id: 12, platform: 'P', accountUid: 'p1', status: 'active' },
    ];
  }
  return [{ id: 21, platform: 'D', accountUid: 'd1', status: 'active' }];
}

test('phase6 upstream: a wake must resume a task parked for an unavailable Pixiv port while the drain is alive', async t => {
  const crawl = setupCrawl(t);
  const round = crawl.rounds.ensureStartupRound();
  const parked = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'full_history' }).task;
  crawl.scheduler.ensureTask({ roundId: round.id, artistId: 2, scope: 'full_history' });

  const hold = Promise.withResolvers();
  let pixivCapacity = 0;
  const calls = [];
  const engine = makeEngine(crawl, {
    pixivCapacity: () => pixivCapacity,
    accountsOf: multisiteAccounts,
    fetchRecords: async (platform, uid) => {
      calls.push(`${platform}:${uid}`);
      if (platform === 'D') {
        await hold.promise;
        return [];
      }
      if (platform === 'P' && pixivCapacity === 0) {
        throw Object.assign(new Error('no_eligible_port'), {
          outcome: 'no_eligible_port',
          listReached: false,
        });
      }
      return [];
    },
  });

  const first = engine.runTasks();
  try {
    for (let i = 0; i < 6; i += 1) await turn();
    assert.deepEqual(calls.filter(value => value.startsWith('Y:')), ['Y:y1']);
    assert.equal(crawl.repository.getTask(parked.id).status, 'queued');
    assert.equal(engine.hasPortWaiters(), true);

    pixivCapacity = 1;
    void engine.runTasks();
    for (let i = 0; i < 6; i += 1) await turn();
    assert.deepEqual(
      calls.filter(value => value.startsWith('P:')),
      ['P:p1'],
      'an eligible Pixiv port must wake the parked task without waiting for the whole drain to stop',
    );
  } finally {
    hold.resolve();
    await first;
  }
});

test('phase6 upstream: a fresh drain still resumes the parked task after the old drain ends', async t => {
  const crawl = setupCrawl(t);
  const round = crawl.rounds.ensureStartupRound();
  const parked = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'full_history' }).task;
  crawl.scheduler.ensureTask({ roundId: round.id, artistId: 2, scope: 'full_history' });

  const hold = Promise.withResolvers();
  let pixivCapacity = 0;
  const calls = [];
  const engine = makeEngine(crawl, {
    pixivCapacity: () => pixivCapacity,
    accountsOf: multisiteAccounts,
    fetchRecords: async (platform, uid) => {
      calls.push(`${platform}:${uid}`);
      if (platform === 'D') {
        await hold.promise;
        return [];
      }
      return [];
    },
  });

  const first = engine.runTasks();
  for (let i = 0; i < 6; i += 1) await turn();
  assert.equal(crawl.repository.getTask(parked.id).status, 'queued');
  hold.resolve();
  await first;

  pixivCapacity = 1;
  await engine.runTasks();
  assert.deepEqual(calls.filter(value => value.startsWith('P:')), ['P:p1']);
  assert.equal(crawl.repository.getTask(parked.id).status, 'done');
});
