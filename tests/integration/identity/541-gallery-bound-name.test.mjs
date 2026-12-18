import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { writeBinding, archiveAccount, restoreAccount, unbindAccount } from '../../../src/server/identity/binding.js';
import { archiveArtistName } from '../../../src/server/identity/names.js';

test('541 verified Y survives changes to other sources and leaves the election on archive', context => {
  const db = openDatabase(':memory:');
  context.after(() => db.close());
  migrate(db);
  const repo = createIdentityRepository(db);
  const artistId = repo.createArtist();
  const bind = (platform, displayName) => writeBinding(repo, { artistId, platform, displayName, accountUid: '1' }).account;
  bind('P', 'pixiv');
  const account = bind('Y', 'artist');
  bind('D', 'dan');
  assert.equal(archiveArtistName(repo, artistId), 'artist');
  archiveAccount(repo, account.id, { confirmed: true });
  assert.equal(archiveArtistName(repo, artistId), 'pixiv');
  restoreAccount(repo, account.id);
  assert.equal(archiveArtistName(repo, artistId), 'artist');
  unbindAccount(repo, account.id);
  assert.equal(archiveArtistName(repo, artistId), 'pixiv');
  assert.equal(repo.currentSourceNames(artistId).y, null);
});
