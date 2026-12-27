import test from 'node:test';
import assert from 'node:assert/strict';
import { libraryFixture } from '../library/_fixture.js';
import { reconcileFirstParty } from '../../../src/server/identity/firstparty-discovery.js';
import { identityFixture } from './_fixture.js';
import { writeBinding } from '../../../src/server/identity/binding.js';
import { hoverNames } from '../../../src/server/identity/names.js';

test('562 564 B站仅有数字 UID，没有用户名时不把 UID 当作用户名和标准名', t => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  const { account } = writeBinding(repo, { artistId, platform: 'BILIBILI', accountUid: '90123' });
  assert.equal(account.account_uid, '90123');
  assert.deepEqual({
    display: repo.getAccount(account.id).display_name,
    standard: repo.currentName(artistId),
    platforms: hoverNames(repo, artistId).platformNames,
  }, { display: '', standard: null, platforms: [] });
});

test('539 562 已核实 P 主页的 B 站链接只证明 UID，不能给站点用户名补造数字昵称', t => {
  const { identityRepo: repo, services } = libraryFixture(t);
  const artistId = repo.createArtist();
  writeBinding(repo, { artistId, platform: 'P', accountUid: '123', displayName: '甲' });
  repo.profilePages.save('P', '123', ['https://space.bilibili.com/90123']);
  assert.equal(reconcileFirstParty(repo, services.repo, artistId), true);
  const [account] = repo.listAccountsByPlatformUid('BILIBILI', '90123');
  assert.equal(account.artist_id, artistId);
  assert.equal(account.binding_origin, 'auto');
  assert.equal(account.first_full_done, 0);
  assert.equal(account.display_name, '');
  assert.deepEqual(hoverNames(repo, artistId).platformNames, ['甲']);
});
