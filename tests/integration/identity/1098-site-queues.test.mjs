import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as turn } from 'node:timers/promises';
import { fixture } from './_startup-source-discovery-fixture.mjs';
import { A, B } from '../library/_fixture.js';
import { createProbeScheduler } from '../../../src/server/account-health/scheduler.js';
import { createStartupArtistRename } from '../../../src/server/wiring/artist-rename.js';

test('1098 blocked Pixiv authorization leaves Y and D identity lookups runnable', async t => {
  const hold = Promise.withResolvers();
  const entered = Promise.withResolvers();
  const f = await fixture(t, raw => raw.startsWith('/ajax/') ?
    [200, { error: false, body: { id: 61, userId: 610 } }] : [200, []], {
    pixivAuthorization: async () => { entered.resolve(); await hold.promise; return { accountUid: 'fixture' }; },
  });
  const seen = [];
  for (const [site, method] of [['Y','fetchPostTags'],['D','fetchPost']]) {
    f.clientFor(site)[method].mock.mockImplementation(async () => {
      seen.push(site);
      return { ok: false, outcome: 'not_found' };
    });
  }
  await f.seed({ a: { '61 p0 a.jpg': A, 'yande.re 71 a.jpg': B }, b: { 'D_31 b.jpg': A } });
  const run = f.run();
  await entered.promise;
  try {
    await turn();
    assert.deepEqual([...new Set(seen)].sort(), ['D','Y']);
  } finally { hold.resolve(); await run; }
});

test('146 blocked P probe leaves Y and D runnable without overlapping same site', async () => {
  const hold = Promise.withResolvers();
  const seen = [];
  const s = createProbeScheduler({
    accountsOf: () => ['P','P','Y','D'].map((platform,id) => ({ id, platform })),
    repo: { getRecord: () => ({ state: 'disabled', plan: { stage: 1, nextDueAt: 1 } }) },
    runner: { async runProbe({accountId}) {
      seen.push(accountId);
      await hold.promise;
      return { record: { plan: { lastVerdict: 'ok' } } };
    } },
  });
  const run = s.runDue({nowMs: 2});
  await turn();
  try { assert.deepEqual([...seen], [0,2,3]); }
  finally { hold.resolve(); await run; }
  assert.deepEqual(seen, [0,2,3,1]);
});

test('946 blocked P name lookup leaves Y and D runnable', async () => {
  const hold = Promise.withResolvers();
  const seen = [];
  const job = createStartupArtistRename({
    identityRepo: {},
    library: { repo: {
      listFolders: () => [{artist_id: 1}, {artist_id: 2}],
      listFiles: id => (id === 1 ? ['61 p0 a.jpg','yande.re 71 a.jpg'] : ['D_31 b.jpg'])
        .map(rel_path => ({rel_path, present: 1})),
    } },
    async resolveNames({source}) { seen.push(source); await hold.promise; return {ok: false}; },
  });
  const run = job.run();
  await turn();
  try { assert.deepEqual([...seen].sort(), ['D','P','Y']); }
  finally { hold.resolve(); await run; }
});

test('1098 D retries before a longer Y Retry-After expires', async t => {
  const hold = Promise.withResolvers();
  const long = Promise.withResolvers();
  const retried = Promise.withResolvers();
  let d = 0;
  let y = 0;
  const f = await fixture(t, raw => {
    if (raw.startsWith('/posts/')) {
      if (++d === 1) return [503, {}];
      retried.resolve();
      return [404, {}];
    }
    return ++y === 1 ? [429, {}, { 'Retry-After': '300' }] : [404, {}];
  }, { wait: async ms => {
    if (ms === 300000) { long.resolve(); await hold.promise; }
  } });
  await f.seed({ a: { 'D_31 a.jpg': A }, b: { 'yande.re 71 b.jpg': B } });
  const run = f.run();
  await long.promise;
  const timeout = setTimeout(() => retried.reject(Error('D retry blocked by Y')), 5000);
  try {
    await retried.promise;
    assert.equal(d, 2);
    assert.equal(y, 1);
  } finally { clearTimeout(timeout); hold.resolve(); await run; }
});
