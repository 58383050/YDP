import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './_startup-source-discovery-fixture.mjs';
import { writeBinding } from '../../../src/server/identity/binding.js';

test('539 verified Pixiv socials bind once and unknown links remain searchable as raw facts', async context => {
  const app = await fixture(context, () => [200, { error: false, body: {
    userId: '710', name: 'artist', webpage: 'https://portfolio.example/a,b',
    social: { twitter: { url: 'https://x.com/Creator' }, other: { url: 'https://outside.example/me' } },
  } }], { records: {}, fetchGet: async () => ({ status: 200, body: '[]' }) });
  const artistId = app.repo.createArtist();
  writeBinding(app.repo, { artistId, platform: 'P', accountUid: '710' });
  await app.run();
  await app.run();
  assert.deepEqual(app.repo.listAccounts(artistId).map(row => row.account_uid), ['710', 'creator']);
  assert.equal(app.requests.filter(path => path === '/ajax/user/710?full=1').length, 1);
  const links = app.db.prepare(`SELECT raw FROM artist_profile_key WHERE site='P' AND lookup IS NULL ORDER BY raw`).all();
  assert.deepEqual(links.map(row => row.raw), ['https://outside.example/me', 'https://portfolio.example/a,b']);
});

test('539 551 verified D links bind both Twitter accounts, inactive and denied links cannot bind', async context => {
  const app = await fixture(context, () => [404, {}], { records: {}, async fetchGet(raw) {
    const urls = ['https://x.com/one', 'https://twitter.com/two', { url: 'https://skeb.jp/@off', is_active: false }, 'https://a.lofter.com'];
    const rows = new URL(raw).pathname === '/artists.json' ? [{ id: 12, name: 'name', urls, url_string: 'https://outside.example/a,b' }] : [];
    return { status: 200, body: JSON.stringify(rows) };
  } });
  const artistId = app.repo.createArtist();
  writeBinding(app.repo, { artistId, platform: 'D', accountUid: '12', displayName: 'name' });
  app.repo.setCandidateStatus(app.repo.addCandidate({ artistId, platform: 'LOFTER', accountUid: 'a' }), 'denied');
  await app.run();
  await app.run();
  assert.deepEqual(app.candidates(), []);
  assert.deepEqual(app.repo.listAccounts(artistId).map(row => [row.platform, row.account_uid]).sort(),
    [['D', '12'], ['TWITTER', 'one'], ['TWITTER', 'two']]);
  assert.deepEqual(app.repo.listArtistCandidates(artistId).map(row => [row.platform, row.account_uid, row.status]),
    [['LOFTER', 'a', 'denied']]);
  assert.ok(app.db.prepare('SELECT 1 FROM artist_profile_key WHERE raw=?').get('https://outside.example/a,b'));
});

test('539 551 Y and Pixiv profiles independently verify two Twitter accounts', async context => {
  const app = await fixture(context, () => [200, { error: false, body: {
    userId: '710', name: 'artist', social: { twitter: { url: 'https://x.com/two' } },
  } }], { records: {}, async fetchGet(raw) {
    const rows = new URL(raw).pathname === '/artist.json'
      ? [{ id: 12, name: 'artist', urls: ['https://twitter.com/one'] }] : [];
    return { status: 200, body: JSON.stringify(rows) };
  } });
  const artistId = app.repo.createArtist();
  writeBinding(app.repo, { artistId, platform: 'P', accountUid: '710' });
  writeBinding(app.repo, { artistId, platform: 'Y', accountUid: '12', displayName: 'artist' });
  await app.run();
  assert.deepEqual(app.candidates(), []);
  assert.deepEqual(app.repo.listAccounts(artistId).map(row => [row.platform, row.account_uid]).sort(),
    [['P', '710'], ['TWITTER', 'one'], ['TWITTER', 'two'], ['Y', '12']]);
});
