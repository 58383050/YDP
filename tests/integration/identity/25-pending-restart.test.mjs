import test from 'node:test';
import assert from 'node:assert/strict';
import { A, B } from '../library/_fixture.js';
import { fixture } from './_startup-source-discovery-fixture.mjs';
import { queueCandidate } from '../../../src/server/identity/binding.js';

const works = ['1136180', '1073414'];

async function pendingArtist(t, interrupted) {
  const f = await fixture(t, (raw) => {
    const url = new URL(raw, 'http://localhost');
    if (url.pathname === '/artist.json') return [200, [{ id: 37633, name: '2sham' }]];
    const id = Number(url.searchParams.get('tags').slice(3));
    if (id === 99) return [429, {}];
    return [200, { posts: [{ id, tags: '2sham' }], tags: { '2sham': 'artist' } }];
  }, { wait: async () => { throw new Error('restart during backoff'); } });
  if (interrupted) {
    await f.seed({ earlier: { '99 earlier.jpg': A } });
    for (let i = 0; i < 5; i++) f.repo.createArtist();
  }
  const id = (await f.seed({ '2sham': { '1136180 2sham.jpg': A, '1073414 2sham.jpg': B } }))['2sham'];
  const evidence = works.flatMap((workId) => {
    const item = { kind: 'local_work_candidate', workId, url: f.origin + '/post/show/' + workId };
    return [item, { ...item, source: 'Y' }];
  });
  const candidate = f.repo.addCandidate({ artistId: id, platform: 'Y', accountUid: '37633', displayName: '2sham', evidence });
  return { f, id, candidate };
}

test('25 unchanged #7 pending works get a turn before unrelated Y throttling across two startups', async (t) => {
  const { f, id, candidate } = await pendingArtist(t, true);
  assert.equal(id, 7);
  for (let i = 0; i < 2; i++) {
    assert.equal((await f.services.verifyAtStartup()).scan.frozen, false);
    await assert.rejects(f.run(), /restart during backoff/);
  }
  assert.deepEqual(f.repo.listAccounts(id).map(a => [a.platform, a.account_uid, a.binding_origin]), [['Y', '37633', 'auto']]);
  assert.equal(f.repo.getCandidate(candidate).status, 'confirmed');
  assert.ok(f.repo.getFetchScope(id));
});

test('25 fresh Y verification supersedes matching sourceless candidate evidence', async (t) => {
  const { f, id } = await pendingArtist(t, false);
  await f.run();
  const [account] = f.repo.listAccounts(id);
  assert.deepEqual(account.bindingEvidence.filter(e => e.workId).map(e => [e.kind, e.source, e.workId]).sort(),
    works.map(pid => ['local_work_author', 'Y', pid]).sort());
});

test('25 pending replaces missing source at equal length and preserves distinct local platforms', async (t) => {
  const { f, id, candidate } = await pendingArtist(t, false);
  const [item] = f.repo.getCandidate(candidate).evidence;
  f.repo.updateCandidate(candidate, { displayName: '2sham', evidence: [item] });
  const observe = source => queueCandidate(f.repo, {
    artistId: id, platform: 'Y', accountUid: '37633', evidence: [{ ...item, source }],
  });
  assert.equal(observe('P').changed, true);
  assert.equal(observe('P').changed, false);
  assert.equal(observe('Y').changed, true);
  assert.deepEqual(f.repo.getCandidate(candidate).evidence.map(e => e.source), ['P', 'Y']);
  assert.equal(f.repo.getCandidate(candidate).status, 'pending');
  assert.deepEqual(f.repo.listAccounts(id), []);
});
