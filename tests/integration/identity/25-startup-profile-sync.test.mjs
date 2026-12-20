import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './_startup-source-discovery-fixture.mjs';
import { start } from './_startup-jobs.mjs';
import { writeBinding } from '../../../src/server/identity/binding.js';
import { DatabaseSync } from 'node:sqlite';
import { createProfileCache } from '../../../src/server/identity/profile-cache.js';
import { refreshPendingProfiles } from '../../../src/server/identity/profile-discovery.js';

test('25 startup builds before library scan and reconciles live pending rows once', async context => {
  const app = await fixture(context, () => [404, {}]);
  const { repo } = app;
  const hold = Promise.withResolvers();
  const paths = [];
  const updates = [];
  start(app, event => updates.push(event), {
    library: { repo: app.services.repo, verifyAtStartup: () => new Promise(() => {}) },
    records: {},
    async fetchGet(raw) {
      paths.push(new URL(raw).pathname);
      await hold.promise;
      const rows = raw.includes('/artists.json') ? [] : [
        { id: 77, name: 'verified', urls: ['https://www.pixiv.net/users/111'] },
        ...[78, 79].map(id => ({ id, name: 'shared' + id, urls: ['https://www.pixiv.net/users/222'] })),
      ];
      return { status: 200, body: JSON.stringify(rows) };
    },
  });
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(paths.sort(), ['/artist.json', '/artists.json']);
  for (const [owner, target] of [['111', '77'], ['222', '78']]) {
    const artistId = repo.createArtist();
    writeBinding(repo, { artistId, platform: 'P', accountUid: owner });
    repo.addCandidate({ artistId, platform: 'Y', accountUid: target });
  }
  hold.resolve();
  await context.waitFor(() => assert.equal(updates.length, 1));
  assert.deepEqual(repo.listArtistCandidates(repo.listAccountsByPlatformUid('P', '222')[0].artist_id)
    .filter(row => row.status === 'pending').map(row => row.account_uid), ['78']);
  assert.deepEqual(app.candidates(), [], '仅刷新索引不提前通知');
  assert.equal(repo.listAccountsByPlatformUid('Y', '77').length, 1);
});

test('25 full refresh joins a bounded scan, stops at shutdown and resumes from the committed page', async context => {
  const db = new DatabaseSync(':memory:');
  context.after(() => db.close());
  const load = createProfileCache(db);
  const lifecycle = new AbortController();
  const pages = [];
  const request = async (site, path) => {
    if (site === 'D') return { status: 200, body: '[]' };
    pages.push(path.split('page=')[1]);
    if (pages.length === 2) lifecycle.abort();
    const rows = pages.length === 1 ? Array.from({ length: 25 }, (_, index) => ({ id: index + 1, name: 'cold' })) : [];
    return { status: 200, body: JSON.stringify(rows) };
  };
  const limited = load(request, 1);
  const full = load(request, Infinity, null, { signal: lifecycle.signal });
  const [index] = await Promise.all([limited, full]);
  assert.deepEqual(index.byName('cold'), []);
  await createProfileCache(db)(request, Infinity);
  assert.deepEqual(pages, ['1', '2', '2']);
  assert.equal(index.byName('cold').length, 25);
});

test('25 failed refresh cannot auto-confirm from stale records, completed replacement removes old links', async context => {
  const app = await fixture(context, () => [404, {}]);
  const { repo, db } = app;
  const artistId = repo.createArtist();
  writeBinding(repo, { artistId, platform: 'P', accountUid: '984' });
  const record = { id: 66, name: 'old', urls: ['https://www.pixiv.net/users/984'] };
  const index = await repo.profiles(site => ({ status: 200, body: JSON.stringify(site === 'Y' ? [record] : []) }), Infinity);
  db.exec('UPDATE artist_profile_sync SET refreshed=0');
  repo.addCandidate({ artistId, platform: 'Y', accountUid: '66' });
  const options = { identityRepo: repo, libraryRepo: app.services.repo, publish: () => {} };
  await refreshPendingProfiles({ ...options, profileRequest: () => ({ status: 429 }) });
  assert.deepEqual(repo.listArtistCandidates(artistId).map(row => [row.account_uid, row.status]), [['66', 'pending']]);
  assert.deepEqual(repo.listAccountsByPlatformUid('Y', '66'), []);
  assert.deepEqual(app.candidates(), []);
  assert.equal(index.byName('old').length, 1);
  await refreshPendingProfiles({ ...options, profileRequest: () => ({ status: 200, body: '[]' }) });
  assert.equal(index.byAccount('P:984').length, 0);
  assert.equal(db.prepare('SELECT count(*) AS total FROM artist_profile_key').get().total, 0);
});

test('25 pending Pixiv owner uses the indexed Y link and live account verification', async context => {
  const app = await fixture(context, raw => raw.startsWith('/ajax/user/610?')
    ? [200, { error: false, body: { userId: 610, name: 'pixiv_owner' } }] : [404, {}], { records: {} });
  const artistId = app.repo.createArtist();
  writeBinding(app.repo, { artistId, platform: 'Y', accountUid: '710', displayName: 'y_artist' });
  app.repo.addCandidate({ artistId, platform: 'P', accountUid: '610' });
  const row = { id: 710, name: 'y_artist', urls: ['https://www.pixiv.net/users/610'] };
  await refreshPendingProfiles({
    identityRepo: app.repo, libraryRepo: app.services.repo, publish: () => {}, revisit: app.run,
    profileRequest: site => ({ status: 200, body: JSON.stringify(site === 'Y' ? [row] : []) }),
  });
  assert.deepEqual(app.requests, ['/ajax/user/610?full=1']);
  assert.deepEqual(app.candidates(), []);
  assert.equal(app.repo.listAccountsByPlatformUid('P', '610')[0].artist_id, artistId);
});
