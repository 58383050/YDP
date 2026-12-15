import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './_startup-source-discovery-fixture.mjs';
import { writeBinding } from '../../../src/server/identity/binding.js';
import { refreshPendingProfiles } from '../../../src/server/identity/profile-discovery.js';
import { profileRequester } from '../../../src/server/wiring/startup-identity.js';
import { createProfileCache } from '../../../src/server/identity/profile-cache.js';
import { DatabaseSync } from 'node:sqlite';

test('25 joined discovery receives completed generations without waiting for offline peers', async context => {
  const db = new DatabaseSync(':memory:');
  context.after(() => db.close());
  const load = createProfileCache(db);
  const stalled = Promise.withResolvers();
  const response = { status: 200, body: '[]' };
  const request = site => site === 'D' ? stalled.promise : response;
  const initial = load(request, Infinity, null, { signal: new AbortController().signal });
  const ready = [];
  const join = load(request, Infinity, () => ready.push('ready'));
  await new Promise(setImmediate);
  const before = ready.length;
  stalled.resolve(response);
  await Promise.all([initial, join]);
  assert.equal(before, 1);
  assert.equal(ready.length, 2);
});

test('25 resume beyond three failures while ready sites reconcile independently', async context => {
  const { repo, services } = await fixture(context, () => [404, {}]);
  const artistId = repo.createArtist();
  writeBinding(repo, { artistId, platform: 'P', accountUid: '987' });
  repo.addCandidate({ artistId, platform: 'Y', accountUid: '9' });
  const waits = [];
  let attempts = 0;
  await refreshPendingProfiles({ identityRepo: repo, libraryRepo: services.repo, publish() {},
    signal: new AbortController().signal,
    wait: async ms => { waits.push(ms); await new Promise(setImmediate); },
    profileRequest(site) {
      if (site === 'Y') return { status: 200, body: JSON.stringify([
        { id: 9, name: 'nine', urls: ['https://www.pixiv.net/users/987'] },
      ]) };
      if (++attempts <= 10) return { status: 0, errorKind: 'timeout' };
      assert.equal(repo.listAccountsByPlatformUid('Y', '9').length, 1);
      return { status: 200, body: '[]' };
    },
  });
  assert.equal(attempts, 11);
  assert.equal(waits.at(-1), 60000);
});

test('25 production fleet links K, S and custom Moebooru via one common first party', async context => {
  const { repo, services, db, clientFor } = await fixture(context, () => [404, {}]);
  db.exec(`UPDATE source_adapter SET target_domain='https://yande.re' WHERE source='Y';
    INSERT INTO source_adapter(source,state,target_domain) VALUES ('EX','active','https://ex.booru.org'),
      ('OFF','disabled','https://off.booru.org')`);
  const artistId = repo.createArtist();
  writeBinding(repo, { artistId, platform: 'Y', accountUid: '9' });
  for (const platform of ['K', 'S', 'EX', 'D']) repo.addCandidate({ artistId, platform, accountUid: '9' });
  const seen = [];
  const request = profileRequester(clientFor, async (raw, options) => {
    const url = new URL(raw);
    seen.push([url.hostname, url.pathname, options.egress?.port, options.timeoutMs]);
    return { status: 200, body: JSON.stringify([{ id: 9, name: url.hostname, urls: ['https://x.com/artist9'] }]) };
  });
  await refreshPendingProfiles({ identityRepo: repo, libraryRepo: services.repo, profileRequest: request, publish() {} });
  assert.deepEqual(seen.map(row => row[0]).sort(), ['127.0.0.1','ex.booru.org','konachan.com','www.sakugabooru.com','yande.re']);
  assert.ok(seen.every(([, path, port, timeout]) => port === (path === '/artists.json' ? 7907 : 8377) && timeout > 10000));
  assert.deepEqual(repo.listAccounts(artistId).map(row => row.platform).sort(), ['D','EX','K','S','Y']);
});
