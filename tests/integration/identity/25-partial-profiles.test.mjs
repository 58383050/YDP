import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createProfileCache } from '../../../src/server/identity/profile-cache.js';
import { fixture } from './_startup-source-discovery-fixture.mjs';
import { writeBinding } from '../../../src/server/identity/binding.js';
import { refreshPendingProfiles } from '../../../src/server/identity/profile-discovery.js';

const target = { name: 'early', urls: ['https://www.pixiv.net/users/111'] };
const page = [{ id: 301, ...target }, ...Array.from({ length: 199 }, (_, index) => ({ id: index + 1, name: 'other' }))];
const reply = rows => ({ status: 200, body: JSON.stringify(rows) });

test('25 D G R34 first committed page is searchable by name and account before completion', async context => {
  const db = new DatabaseSync(':memory:');
  context.after(() => db.close());
  db.exec(`CREATE TABLE artist_selection(artist_id INTEGER PRIMARY KEY);
    CREATE TABLE artist_name(id INTEGER, artist_id INTEGER, name TEXT, is_falsified INTEGER);
    INSERT INTO artist_name VALUES (1,1,'early',0),(2,2,'late',0)`);
  const request = Object.assign(site => reply(site === 'D' ? page : [{ id: 'early', ...target }]), { sites: ['D','G','R34'] });
  const reader = await createProfileCache(db)(request, 1, null, { currentOnly: true });
  const rows = reader.byName('early');
  assert.deepEqual(rows.map(row => row.site).sort(), request.sites);
  assert.deepEqual(reader.byAccount('P:111'), rows);
  for (const row of rows) assert.equal(reader.links(row)[0].lookup, 'P:111');
  assert.equal(db.prepare('SELECT count(*) AS total FROM artist_profile_sync WHERE refreshed=0 AND generation=0').get().total, 3);
});

test('25 D pending binding resolves from a committed page while the next page fails', async context => {
  const app = await fixture(context, () => [404, {}]);
  const artistId = app.repo.createArtist();
  writeBinding(app.repo, { artistId, platform: 'P', accountUid: '111' });
  app.repo.addCandidate({ artistId, platform: 'D', accountUid: '301' });
  const profileRequest = Object.assign((site, path) => path.endsWith('page=1') ? reply(page) : { status: 429 }, { sites: ['D'] });
  await refreshPendingProfiles({ identityRepo: app.repo, libraryRepo: app.services.repo, profileRequest, publish() {} });
  assert.equal(app.repo.listAccountsByPlatformUid('D', '301').length, 1);
});
