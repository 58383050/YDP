import test from 'node:test';
import assert from 'node:assert/strict';
import { A, B } from '../library/_fixture.js';
import { fixture } from './_startup-source-discovery-fixture.mjs';
import { directArtists } from '../../../src/server/identity/startup-samples.js';

function station(raw) {
  const url = new URL(raw, 'http://localhost');
  if (url.pathname === '/artist.json') {
    const name = url.searchParams.get('name');
    return [200, [{ name, id: name === '2sham' ? 37633 : 35115 }]];
  }
  const tags = url.searchParams.get('tags');
  const pid = Number(tags.match(/\d+/)[0]);
  if (pid === 61) return [200, []];
  const id = pid < 100 ? pid + 100 : pid;
  const names = id === 1136180 ? '2sham haori_io' : '2sham';
  return [200, { posts: [{ id, tags: names, source: pid > 100000 ? '' : 'https://www.pixiv.net/artworks/' + (id - 100) }],
    tags: Object.fromEntries(names.split(' ').map(name => [name, 'artist'])) }];
}

test('25 P-only Y pending reaches a third independent anchor before full scan', async t => {
  const indexed = { ready: Promise.resolve(false) };
  const f = await fixture(t, station, { crossSource: true, noPixiv: true, indexed });
  const { artist } = await f.seed({ artist: {
    '61 p0 artist.jpg': A, '62 p0 artist.jpg': B, '63 p0 artist.jpg': Buffer.concat([A, B]),
  } });
  f.repo.addCandidate({ artistId: artist, platform: 'Y', accountUid: '37633', displayName: '2sham',
    evidence: [{ kind: 'local_work_candidate', source: 'P', workId: '62', url: f.origin + '/post/show/162' }] });
  indexed.direct = await directArtists(f.repo, f.services.repo, f.repo.pendingArtistIds());
  await f.run();
  assert.deepEqual(f.repo.listAccounts(artist).map(a => a.account_uid), ['37633']);
  const pixiv = indexed.direct[0].works.get('P');
  assert.deepEqual(pixiv.samples.map(w => w.id), ['61', '62']);
  assert.deepEqual(pixiv.backlinkSamples.map(w => w.id), ['61', '62', '63']);
});

for (const unrelated of [false, true]) {
  test('25 #7 shared credit and two solo works, unrelated conflicting evidence=' + unrelated, async t => {
    const f = await fixture(t, station);
    const id = (await f.seed({ '2sham': {
      '1136180 2sham.jpg': A, '1073414 2sham.jpg': B, '1078988 2sham.jpg': Buffer.concat([A, B]),
    } }))['2sham'];
    const add = (accountUid, displayName, ids) => f.repo.addCandidate({ artistId: id, platform: 'Y',
      accountUid, displayName, evidence: ids.map(workId => ({ kind: 'local_work_candidate',
        source: 'Y', workId, url: f.origin + '/post/show/' + workId })) });
    const target = add('37633', '2sham', ['1136180', '1073414']);
    const other = add('35115', 'haori_io', unrelated ? ['1136180', '99'] : ['1136180']);
    await f.run();
    assert.equal(f.repo.getCandidate(other).status, 'pending');
    assert.equal(f.repo.getCandidate(target).status, unrelated ? 'pending' : 'confirmed');
    assert.deepEqual(f.repo.listAccounts(id).map(a => a.account_uid), unrelated ? [] : ['37633']);
  });
}
