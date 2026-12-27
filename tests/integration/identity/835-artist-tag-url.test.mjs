import test from 'node:test';
import assert from 'node:assert/strict';
import { createIdentifyRoutes } from '../../../src/server/identity/identify.js';
import { registerArtist } from '../../../src/server/identity/binding.js';
import { fixture } from './_startup-source-discovery-fixture.mjs';
import { identifyApp } from '../../unit/b12/_835-platform.js';
import { postJson } from '../b12/_identify-harness.js';

const url = 'https://yande.re/post?tags=criin';
const page = async finalUrl => ({ ok: true, status: 200, finalUrl });

for (const [platform, link, name, path, key] of [
  ['Y', url, 'criin', '/artist.json', 'name'],
  ['D', 'https://danbooru.donmai.us/posts?page=2&tags=a%2Bb_%28art%29', 'a+b_(art)', '/artists.json', 'search[name]'],
]) {
  test(`835 ${platform} tag URL queries the artist and associates only with the selected target`, async t => {
    const artists = { [name]: { id: 710, name } };
    const { base, repo, platform: station } = await identifyApp(t, {
      data: { yArtists: artists, dArtists: artists }, fetchGet: page,
    });
    const post = body => postJson(new URL(base).port, { url: link, ...body });
    const artistId = registerArtist(repo);
    const preview = await post({});
    assert.deepEqual(station.requests, [{ path, query: { [key]: name } }]);
    assert.equal(preview.body.candidates.length, 1);
    assert.equal(preview.body.candidates[0].displayName, name);
    assert.equal(repo.countAccounts(artistId), 0);
    const result = await post({ artistId });
    assert.equal(result.body.candidates[0].account.artist_id, artistId);
    assert.deepEqual(repo.listAccounts(artistId).map(a => [a.platform, a.accountUid]), [[platform, '710']]);
  });
}

test('835 ambiguous searches, unrelated hosts, missing artists and conflicting constraints cannot bind', async t => {
  const { base, repo, platform } = await identifyApp(t, {
    fetchGet: page, data: { yArtists: { criin: { id: 710, name: 'criin' } } },
  });
  for (const input of [
    { url: url + '+blue' }, { url: url + '&tags=other' }, { url: 'https://yande.re/post?tags=' },
    { url: url.replace('yande.re', 'yande.re.example') }, { url: url.replace('/post?', '/posts?') },
    { url, platform: 'D' }, { url, accountUid: '999' }, { url: url.replace('criin', 'unknown') },
  ]) {
    const { body } = await postJson(new URL(base).port, { ...input, createArtist: true });
    assert.deepEqual(body, { outcome: 'uncertain', candidates: [] });
  }
  assert.deepEqual(platform.requests.map(r => r.query.name), ['criin', 'unknown']);
  assert.equal(repo.listAllAccounts().length, 0);
});

test('835 new Y tag binding starts targeted discovery and verifies the linked Pixiv user', async t => {
  const f = await fixture(t, raw => {
    const path = new URL(raw, 'http://localhost').pathname;
    if (path === '/artist.json') return [200, [{ id: 710, name: 'criin', urls: [{ url: 'https://www.pixiv.net/users/610' }] }]];
    if (path === '/artist/show/710') return [200, '<html></html>', { 'content-type': 'text/html' }];
    if (path === '/ajax/user/610') return [200, { error: false, body: { userId: 610, name: 'criin' } }];
    return [404, {}];
  }, { artistLinks: true });
  const runs = [];
  const [identify] = createIdentifyRoutes({
    repo: f.repo, clientFor: f.clientFor, fetchGet: page,
    discoverArtist(id) { runs.push(f.run(id)); },
  });
  await identify.handler({ body: { url } });
  assert.equal(runs.length, 0);
  const result = await identify.handler({ body: { url, createArtist: true } });
  assert.equal(runs.length, 1);
  await Promise.all(runs);
  const id = result.candidates[0].account.artist_id;
  assert.deepEqual(f.repo.listAccounts(id).map(a => [a.platform, a.accountUid]).sort(), [['P', '610'], ['Y', '710']]);
  await identify.handler({ body: { url, artistId: id } });
  assert.equal(runs.length, 1);
});
