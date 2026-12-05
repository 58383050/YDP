import assert from 'node:assert/strict';
import test from 'node:test';
import { createArtistFromIdentification } from '../../../src/server/identity/binding.js';
import { renameArtist } from '../../../src/server/identity/names.js';
import { identityFixture } from './_fixture.js';

test('1098 a remotely identified artist has a standard name for formal downloads', (t) => {
  const { repo } = identityFixture(t);
  const candidate = {
    platform: 'D', accountUid: '123', displayName: 'Remote Artist', evidence: [{ kind: 'cross_link' }],
  };
  const [{ account }] = createArtistFromIdentification(repo, [candidate]);
  const artistId = account.artist_id;

  assert.equal(repo.currentName(artistId), 'Remote Artist');
  renameArtist(repo, artistId, 'Local Folder');
  const [repeat] = createArtistFromIdentification(repo, [candidate]);
  assert.equal(repeat.account.artist_id, artistId);
  assert.equal(repo.currentName(artistId), 'Local Folder');
});
