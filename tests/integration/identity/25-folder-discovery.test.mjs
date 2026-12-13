import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './_startup-source-discovery-fixture.mjs';
import { contentKeyOfBytes } from '../../../src/server/library/content-key.js';
import { directArtists } from '../../../src/server/identity/startup-samples.js';
import { A, B, C } from '../library/_fixture.js';
import { writeBinding, denyCandidate } from '../../../src/server/identity/binding.js';

test('25 tomid continues past an unresolved author to two independent Y signatures', async t => {
  const indexed = { ready: Promise.resolve(false) };
  const f = await fixture(t, raw => {
    const url = new URL(raw, f.origin);
    if (url.pathname === '/artist.json') return [200, [{ id: 44556, name: 'tomid' }]];
    const n = Number(url.searchParams.get('tags').match(/\d+/)[0]) % 100;
    if (n === 63) return [200, []];
    return [200, { posts: [{ id: n + 100, tags: 'tomid', source: 'https://www.pixiv.net/artworks/' + n }],
      tags: { tomid: n === 61 ? 'general' : 'artist' } }];
  }, { crossSource: true, indexed });
  const { tomid } = await f.seed({ tomid: {
    '61 p0 tomid.jpg': A, '62 p0 tomid.jpg': B, '63 p0 tomid.jpg': C, '64 p0 tomid.jpg': Buffer.concat([A, B]),
  } });
  writeBinding(f.repo, { artistId: tomid, platform: 'P', accountUid: '35738228' });
  const id = f.repo.addCandidate({ artistId: tomid, platform: 'Y', accountUid: '44556', displayName: 'tomid',
    evidence: [{ kind: 'local_work_candidate', source: 'P', workId: '62', url: f.origin + '/post/show/162' }] });
  indexed.direct = await directArtists(f.repo, f.services.repo, [tomid]);
  // A third initial sample has no hit, so the fourth PID is required.
  await f.run();
  assert.equal(f.repo.getCandidate(id).status, 'confirmed');
  assert.ok(f.requests.some(r => r.includes('*64*')));
});

for (const mode of ['same owner', 'different owner', 'no link', 'denied']) {
  test('25 circle folder exact records require independent Pixiv ownership: ' + mode, async t => {
    const name = 'niliu_chahui';
    const uid = mode === 'different owner' ? 99 : 50258193;
    const urls = mode === 'no link' ? [] : ['https://www.pixiv.net/users/' + uid];
    const f = await fixture(t, raw => {
      const url = new URL(raw, f.origin);
      if (url.pathname === '/artist.json' && url.searchParams.get('name') === 'sarena') {
        return [200, [{ id: 41950, name: 'sarena' }]];
      }
      if (url.pathname === '/artist.json') return [200, [{ id: 27459, name, urls }]];
      if (url.pathname === '/artists.json') return [200, [{ id: 142920, name, urls: [] }]];
      if (url.searchParams.get('tags') === 'id:1131428') {
        return [200, { posts: [{ id: 1131428, tags: name + ' sarena' }], tags: { [name]: 'circle', sarena: 'artist' } }];
      }
      if (url.pathname === '/post.json') return [200, { posts: [{ id: 1191742, tags: name }], tags: { [name]: 'circle' } }];
      if (url.pathname.startsWith('/ajax/illust/')) return [200, { error: false, body: { id: 81281324, userId: 50258193 } }];
      if (url.pathname.startsWith('/ajax/user/')) return [200, { error: false, body: { userId: uid } }];
      return [404, {}];
    }, { artistLinks: true });
    const artistId = (await f.seed({ [name]: { '81281324 p0 niliu_chahui.jpg': A,
      'yande.re 1131428 x.jpg': C, 'yande.re 1191742 x.jpg': B } }))[name];
    denyCandidate(f.repo, f.repo.addCandidate({
      artistId, platform: 'Y', accountUid: '41950', displayName: 'sarena', evidence: [],
    }));
    if (mode === 'denied') denyCandidate(f.repo, f.repo.addCandidate({
      artistId, platform: 'Y', accountUid: '27459', displayName: name, evidence: [],
    }));
    await f.run();
    const accounts = () => f.repo.listAccounts(artistId).map(a => a.platform).sort();
    assert.deepEqual(accounts(), mode === 'same owner' ? ['P', 'Y'] : ['P']);
    assert.ok(f.candidates().some(c => c.platform === 'D' && c.account_uid === '142920'));
    assert.equal(f.candidates().some(c => c.platform === 'Y'), ['different owner', 'no link'].includes(mode));
    await f.run();
    assert.deepEqual(accounts(), mode === 'same owner' ? ['P', 'Y'] : ['P']);
  });
}




test('25 exact D folder catalogue needs two distinct local hashes and verified signatures', async t => {
  const name = 'meion';
  const posts = [A, B].map((bytes, i) => ({ id: 90 + i, md5: contentKeyOfBytes(bytes), tag_string_artist: name }));
  const f = await fixture(t, raw => {
    const { pathname } = new URL(raw, f.origin);
    if (pathname === '/artists.json') return [200, [{ id: 154307, name }]];
    if (pathname === '/posts.json') return [200, posts];
    if (pathname.startsWith('/posts/')) return [200, posts.find(p => pathname === '/posts/' + p.id + '.json')];
    return [404, {}];
  }, { artistLinks: true, crossSource: true });
  const { meion } = await f.seed({ meion: { '61 p0 meion.jpg': A, '62 p0 meion.jpg': B } });
  writeBinding(f.repo, { artistId: meion, platform: 'P', accountUid: '5271609' });
  await f.run();
  const d = f.repo.listAccounts(meion).find(a => a.platform === 'D');
  assert.equal(d?.account_uid, '154307');
  assert.equal(d.bindingEvidence.filter(e => e.kind === 'local_work_author').length, 2);
});

test('25 mixed unbound folder runs before unrelated bound history', async t => {
  const f = await fixture(t, raw => {
    if (raw.startsWith('/ajax/illust/')) return [200, { error: false, body: { id: 61, userId: 610 } }];
    return [404, {}];
  });
  const { first } = await f.seed({ first: { 'yande.re 91 first.jpg': A } });
  writeBinding(f.repo, { artistId: first, platform: 'Y', accountUid: '719' });
  await f.seed({ mixed: { '61 p0 mixed.jpg': B, 'yande.re 92 mixed.jpg': C } });
  await f.run();
  assert.ok(!f.requests[0].includes('id%3A91'));
});

test('25 a weak name cannot bootstrap Pixiv on restart without a local author', async t => {
  const f = await fixture(t, raw => {
    if (raw.startsWith('/artist.json')) return [200, [{ id: 27459, name: 'circle', urls: ['https://www.pixiv.net/users/50258193'] }]];
    if (raw.startsWith('/ajax/user/')) return [200, { error: false, body: { userId: 50258193 } }];
    return [404, {}];
  }, { artistLinks: true });
  const { circle } = await f.seed({ circle: { 'yande.re 91 circle.jpg': A } });
  await f.run();
  await f.run();
  assert.deepEqual(f.repo.listAccounts(circle), []);
  assert.deepEqual(f.candidates().map(c => c.account_uid), ['27459']);
});
