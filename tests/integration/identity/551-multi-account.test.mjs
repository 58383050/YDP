import { listArtistPanel } from '../../../src/server/artist-panel/query.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { A, B, C } from '../library/_fixture.js';
import { fixture } from './_startup-source-discovery-fixture.mjs';

const uids = ['9368614', '75736365'];
const fourth = Buffer.from('fourth');
function station(raw) {
  const { pathname, searchParams } = new URL(raw, 'http://localhost');
  if (pathname.startsWith('/ajax/illust/')) {
    const id = Number(pathname.split('/').at(-1));
    return [200, { error: false, body: { id, userId: Number(uids[Number(id > 62)]), userName: 'sarena' } }];
  }
  if (pathname === '/artist.json') return [200, [{ id: 41950, name: 'sarena' }]];
  const id = Number(searchParams.get('tags').slice(3));
  return [200, { posts: [{ id, tags: 'sarena', source: 'https://www.pixiv.net/artworks/' + (id - 10) }],
    tags: { sarena: 'artist' } }];
}

for (const [label, direct, last] of [
  ['Y backlinks', false, fourth], ['local P', true, fourth], ['duplicate content', false, C],
]) {
  test('551 independent same-platform accounts: ' + label, async t => {
    const f = await fixture(t, station);
    const files = Object.fromEntries([A, B, C, last].map((bytes, i) =>
      [direct ? (61 + i) + ' p0 sarena.jpg' : 'yande.re ' + (71 + i) + ' sarena.jpg', bytes]));
    const { sarena } = await f.seed({ sarena: files });
    const pending = uids.map(accountUid => f.repo.addCandidate({
      artistId: sarena, platform: 'P', accountUid, displayName: 'sarena', evidence: [],
    }));
    await f.run();
    const accounts = f.repo.listAccounts(sarena).filter(a => a.platform === 'P');
    assert.deepEqual(accounts.map(a => [a.account_uid, a.binding_origin,
      a.bindingEvidence.filter(e => e.kind === 'local_work_author').map(e => e.workId).sort()]),
      uids.slice(0, last === C ? 1 : 2).map((uid, i) =>
        [uid, 'auto', [0, 1].map(n => String((direct ? 61 : 71) + 2 * i + n))]));
    const panel = listArtistPanel(f.repo, { platformBaseUrl: 'https://www.pixiv.net' });
    assert.deepEqual(panel.artists[0].accounts.filter(a => a.platform === 'P').map(a => a.homepageUrl),
      accounts.map(a => 'https://www.pixiv.net/users/' + a.account_uid));
    assert.deepEqual(pending.map(id => f.repo.getCandidate(id).status),
      ['confirmed', last === C ? 'pending' : 'confirmed']);
  });
}

test('551 a second UID reaches threshold after the first was bound', async t => {
  const f = await fixture(t, station);
  const { sarena } = await f.seed({ sarena: {
    'yande.re 71 a.jpg': A, 'yande.re 72 a.jpg': B, 'yande.re 73 a.jpg': C,
  } });
  await f.run();
  assert.deepEqual(f.candidates().map(row => row.account_uid), [uids[1]]);
  await f.seed({ sarena: { 'yande.re 74 a.jpg': fourth } });
  await f.run();
  assert.deepEqual(f.repo.listAccounts(sarena).filter(a => a.platform === 'P').map(a => a.account_uid), uids);
  assert.deepEqual(f.candidates(), []);
});

test('551 reverse Y lookup continues when the first two matches have different authors', async t => {
  const f = await fixture(t, raw => {
    const { pathname, searchParams } = new URL(raw, 'http://localhost');
    if (pathname.startsWith('/ajax/')) return station(raw);
    if (pathname === '/artist.json') {
      const name = searchParams.get('name');
      return [200, [{ id: name === 'one' ? 710 : 711, name }]];
    }
    const query = searchParams.get('tags');
    const id = Number(query.match(/\d+/)[0]) + (query.startsWith('source:') ? 100 : 0);
    const tags = id % 2 ? 'one' : 'two';
    return [200, { posts: [{ id, tags, source: 'https://www.pixiv.net/artworks/' + (id - 100) }],
      tags: { [tags]: 'artist' } }];
  }, { crossSource: true });
  const { artist } = await f.seed({ artist: {
    '61 p0 artist.jpg': A, '62 p0 artist.jpg': B, '63 p0 artist.jpg': C, '64 p0 artist.jpg': fourth,
  } });
  await f.run();
  assert.deepEqual(f.repo.listAccounts(artist).filter(a => a.platform === 'Y'), []);
  assert.deepEqual(f.candidates().filter(row => row.platform === 'Y').map(row => row.account_uid).sort(), ['710', '711']);
});

test('551 all already-read Y authors participate even when the first two agree', async t => {
  const f = await fixture(t, raw => {
    const { pathname, searchParams } = new URL(raw, 'http://localhost');
    if (pathname === '/artist.json') {
      const name = searchParams.get('name');
      return [200, [{ id: name === 'one' ? 710 : 711, name }]];
    }
    const id = Number(searchParams.get('tags').slice(3));
    const tags = id <= 72 ? 'one' : 'two';
    return [200, { posts: [{ id, tags }], tags: { [tags]: 'artist' } }];
  });
  const { artist } = await f.seed({ artist: {
    'yande.re 71 artist.jpg': A, 'yande.re 72 artist.jpg': B,
    'yande.re 73 artist.jpg': C, 'yande.re 74 artist.jpg': fourth,
  } });
  await f.run();
  assert.deepEqual(f.repo.listAccounts(artist), []);
  assert.deepEqual(f.candidates().map(row => row.account_uid).sort(), ['710', '711']);
});

test('551 3A existing first Y binding is not overwritten by a second UID', async t => {
  const f = await fixture(t, raw => {
    const { pathname, searchParams } = new URL(raw, 'http://localhost');
    if (pathname === '/artist.json') {
      const name = searchParams.get('name');
      return [200, [{ id: name === 'one' ? 710 : 711, name }]];
    }
    const id = Number(searchParams.get('tags').slice(3));
    const tags = id <= 72 ? 'one' : 'two';
    return [200, { posts: [{ id, tags }], tags: { [tags]: 'artist' } }];
  });
  const { artist } = await f.seed({ artist: {
    'yande.re 71 artist.jpg': A, 'yande.re 72 artist.jpg': B,
  } });
  await f.run();
  assert.deepEqual(f.repo.listAccounts(artist).filter(a => a.platform === 'Y')
    .map(a => [a.account_uid, a.binding_origin]), [['710', 'auto']]);
  await f.seed({ artist: { 'yande.re 73 artist.jpg': C, 'yande.re 74 artist.jpg': fourth } });
  await f.run();
  assert.deepEqual(f.repo.listAccounts(artist).filter(a => a.platform === 'Y')
    .map(a => [a.account_uid, a.binding_origin]), [['710', 'auto']]);
  assert.deepEqual(f.repo.listAccountsByPlatformUid('Y', '711'), []);
});
