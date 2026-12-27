import test from 'node:test';
import assert from 'node:assert/strict';
import { A, B, C } from '../library/_fixture.js';
import { fixture } from './_startup-source-discovery-fixture.mjs';

const files = { '100055057 p0 Emil.png': A, '101222743 p0 Emil.png': B };

function station(raw) {
  if (!raw.startsWith('/ajax/illust/')) return [200, []];
  const id = Number(raw.split('/').at(-1));
  return [200, { error: false, body: { id, userId: 8385649, userName: 'Emil' } }];
}

test('539 zero-account P folders bind before their own Y search while unrelated Y requests may run', async t => {
  const observed = [];
  const f = await fixture(t, raw => {
    if (new URL(raw, f.origin).searchParams.get('tags')?.startsWith('source:')) observed.push(f.repo.listAccounts(Emil).map(a => a.accountUid));
    return station(raw);
  }, { crossSource: true });
  const { earlier } = await f.seed({ earlier: { 'yande.re 71 earlier.jpg': C } });
  const { Emil } = await f.seed({ Emil: files });
  assert.ok(earlier < Emil);
  f.startup.register();
  await f.run();
  await Promise.all(f.wakeups);
  assert.equal(observed.length, 2);
  assert.deepEqual(observed[0], ['8385649']);
  assert.deepEqual(observed.at(-1), ['8385649']);
  assert.equal(f.requests.filter(r => r.startsWith('/ajax/')).length, 2);
  assert.deepEqual(f.fetched, [['P', '8385649']]);
});

test('539 an outstanding Y review cannot hold verified P folders after indexing', async t => {
  const blocked = Promise.withResolvers();
  const entered = Promise.withResolvers();
  const confirmed = Promise.withResolvers();
  const f = await fixture(t, async raw => {
    if (raw.startsWith('/post.json')) {
      entered.resolve();
      await blocked.promise;
    }
    return station(raw);
  }, { publish: () => confirmed.resolve(true) });
  const { old, Emil } = await f.seed({ old: { 'yande.re 71 old.jpg': C }, Emil: files });
  f.repo.addCandidate({ artistId: old, platform: 'Y', accountUid: '71', displayName: 'old', evidence: [] });
  const running = f.run();
  let timer;
  try {
    await entered.promise;
    const deadline = new Promise(resolve => { timer = setTimeout(() => resolve(false), 3000); });
    assert.equal(await Promise.race([confirmed.promise, deadline]), true);
    assert.deepEqual(f.repo.listAccounts(Emil).map(a => a.accountUid), ['8385649']);
  } finally {
    clearTimeout(timer);
    blocked.resolve();
    await running;
  }
});

test('539 incomplete library verification never starts P discovery', async t => {
  const f = await fixture(t, station, { indexed: { direct: [], ready: Promise.resolve(false) } });
  const { Emil } = await f.seed({ Emil: files });
  await f.run();
  assert.deepEqual(f.requests, []);
  assert.deepEqual(f.repo.listAccounts(Emil), []);
});

for (const reason of ['duplicate bytes', 'different authors', 'shared PID']) {
  test('539 no early binding for ' + reason, async t => {
    const observed = [];
    const f = await fixture(t, raw => {
      if (!raw.startsWith('/ajax/')) observed.push(f.repo.countAccounts(Emil));
      const reply = station(raw);
      if (reason === 'different authors' && raw.endsWith('/101222743')) reply[1].body.userId = 999;
      return reply;
    }, { crossSource: true });
    const { Emil } = await f.seed({ Emil: {
      ...files, '101222743 p0 Emil.png': reason === 'duplicate bytes' ? A : B,
    } });
    if (reason === 'shared PID') await f.seed({ other: { '100055057 p0 other.png': C } });
    await f.run();
    assert.equal(observed[0], 0);
    if (reason !== 'duplicate bytes') assert.deepEqual(f.repo.listAccounts(Emil), []);
  });
}
