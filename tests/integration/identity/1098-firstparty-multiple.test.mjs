import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './_startup-source-discovery-fixture.mjs';
import { writeBinding } from '../../../src/server/identity/binding.js';
import { reconcileFirstParty } from '../../../src/server/identity/firstparty-discovery.js';
import { refreshPendingProfiles } from '../../../src/server/identity/profile-discovery.js';

test('1098 multiple links promote pending UIDs without taking another artist’s account', async context => {
  const { repo, services } = await fixture(context, () => [404, {}]);
  const artistId = repo.createArtist();
  writeBinding(repo, { artistId, platform: 'P', accountUid: '123' });
  const platform = 'TWITTER';
  writeBinding(repo, { artistId, platform, accountUid: 'prior' });
  writeBinding(repo, { artistId: repo.createArtist(), platform, accountUid: 'taken' });
  repo.addCandidate({ artistId, platform, accountUid: 'first' });
  repo.profilePages.save('P', '123', ['first', 'second', 'taken'].map(uid => 'https://x.com/' + uid));
  const discover = () => reconcileFirstParty(repo, services.repo, artistId);
  assert.equal(discover(), true);
  assert.deepEqual(repo.listAccounts(artistId).map(row => row.account_uid).sort(), ['123', 'first', 'prior', 'second']);
  assert.deepEqual(repo.listArtistCandidates(artistId).map(row => [row.account_uid, row.status]).sort(),
    [['first', 'confirmed'], ['taken', 'pending']]);
  assert.equal(discover(), false);
});

test('1098 pending refresh follows both Pixiv profiles to Bluesky', async context => {
  const { repo, services } = await fixture(context, () => [404, {}]);
  const artistId = repo.createArtist();
  for (const uid of ['123', '456']) {
    writeBinding(repo, { artistId, platform: 'P', accountUid: uid });
    const accountUid = 'art' + uid + '.bsky.social';
    repo.profilePages.save('P', uid, ['https://bsky.app/profile/' + accountUid]);
    repo.addCandidate({ artistId, platform: 'BLUESKY', accountUid });
  }
  await refreshPendingProfiles({ identityRepo: repo, libraryRepo: services.repo,
    profileRequest: async () => ({ status: 200, body: '[]' }), publish() {} });
  assert.deepEqual(repo.listArtistCandidates(artistId).map(row => row.status), ['confirmed', 'confirmed']);
  assert.equal(repo.listAccounts(artistId).length, 4);
});

test('1098 reconcileFirstParty ignores blocked twitter bot handle even from cached profile index', async context => {
  const { repo, services } = await fixture(context, () => [404, {}]);
  const artistId = repo.createArtist();
  writeBinding(repo, { artistId, platform: 'D', accountUid: '491930' });
  const index = {
    links: () => [
      { lookup: 'TWITTER:danboorubot', raw: 'https://twitter.com/danboorubot' },
      { lookup: 'TWITTER:realartist', raw: 'https://x.com/realartist' },
    ],
  };
  assert.equal(reconcileFirstParty(repo, services.repo, artistId, index), true);
  assert.deepEqual(
    repo.listAccounts(artistId).filter(row => row.platform === 'TWITTER').map(row => row.account_uid),
    ['realartist'],
  );
  assert.deepEqual(repo.listArtistCandidates(artistId), []);
});
