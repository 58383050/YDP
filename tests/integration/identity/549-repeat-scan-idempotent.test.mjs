// seq 549：重复扫描不得重复通知或重复堆积候选。
// 手动绑定账号的首署冲突在每次启动扫描时都会重算；第二次及以后必须复用同一条 pending 候选，
// 且不再发布新的 identity 变更，避免通知侧栏重复弹出同一件事。
import test from 'node:test';
import assert from 'node:assert/strict';
import { A, makeFolder, libraryFixture } from '../library/_fixture.js';
import { createCreditImport } from '../../../src/server/identity/credit-import.js';
import { createSociety } from '../../../src/server/identity/societies.js';

test('549 repeated startup scans keep one manual_split candidate and publish once', async t => {
  const { db, identityRepo: repo, services: library, libraryRoot } = libraryFixture(t);
  const file = 'yande.re 912 guest.jpg';
  makeFolder(libraryRoot, 'home', { [file]: A });
  await library.verifyAtStartup();
  const owner = library.repo.findFolderByRelPath('home').artist_id;
  repo.addAccount({ artistId: owner, platform: 'Y', accountUid: '81', displayName: 'home',
    origin: 'auto', evidence: [{ kind: 'catalog_tag', tag: 'home' }] });
  repo.addAccount({ artistId: owner, platform: 'Y', accountUid: '82', displayName: 'guest',
    origin: 'manual', evidence: [{ kind: 'catalog_tag', tag: 'guest' }] });
  createSociety(repo, { name: 'home', evidence: [{ kind: 'site_circle' }] });

  const events = [];
  const importer = createCreditImport({ db, repo, library, assignOwner: () => {},
    discoverArtist: () => {}, publish: (event) => events.push(event) });
  const read = async () => ({ credits: { tags: ['guest'], types: { guest: 'artist' } },
    candidates: [{ platform: 'Y', displayName: 'guest', accountUid: '82', evidence: [] }] });

  assert.equal(await importer.splitLocal(owner, read), false);
  const first = repo.listArtistCandidates(owner).map(row => [row.account_uid, row.status]);
  assert.deepEqual(first, [['82', 'pending']]);
  assert.equal(events.length, 1);
  assert.deepEqual(events[0], { kind: 'identity' });

  assert.equal(await importer.splitLocal(owner, read), false);
  assert.equal(await importer.splitLocal(owner, read), false);
  const after = repo.listArtistCandidates(owner).map(row => [row.account_uid, row.status]);
  assert.deepEqual(after, [['82', 'pending']]);
  assert.equal(events.length, 1);
  assert.equal(repo.listAccountsByPlatformUid('Y', '82').length, 1);
  assert.equal(repo.listArtists().length, 1);
});
