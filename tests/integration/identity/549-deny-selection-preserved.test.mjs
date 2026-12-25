// seq 549：拒绝候选后的勾选保持。deny（含独立建档的拆分 deny）不得清空
// 用户已勾选的其他画师；无独立建档的普通 deny 不应改变任何勾选。
import test from 'node:test';
import assert from 'node:assert/strict';
import { A, makeFolder, libraryFixture, call, startServer } from '../library/_fixture.js';
import { createIdentityRoutes } from '../../../src/server/identity/routes.js';

async function setup(t) {
  const { db, libraryRoot, services: library, identityRepo: repo, review } = libraryFixture(t);
  makeFolder(libraryRoot, 'home', { 'yande.re 912 bystander guest.jpg': A });
  await library.verifyAtStartup();
  const owner = library.repo.findFolderByRelPath('home').artist_id;
  const other = repo.ensureArtistFromFolder('other');
  repo.setSelection(owner, true);
  repo.setSelection(other, true);
  // 桩返回不匹配的首位作者，使拆分匹配为空、不迁图，聚焦勾选保持本身。
  const platformClient = () => ({ async fetchPostTags() {
    return { ok: true, tags: { other: 'artist' }, orderedTags: ['other'], work: {} };
  } });
  const base = await startServer(t, createIdentityRoutes({ assignOwner: review.assignSplitOwner, repo, library, db, platformClient }));
  return { repo, base, owner, other };
}

test('549 plain deny clears only the candidate and keeps every selection', async t => {
  const { repo, base, owner, other } = await setup(t);
  assert.deepEqual(repo.listSelection(), [owner, other].sort((a, b) => a - b));
  const id = repo.addCandidate({ artistId: owner, platform: 'Y', accountUid: '82',
    displayName: 'guest', evidence: [{ kind: 'catalog_tag', tag: 'guest' }] });
  const result = await call(base, `/api/binding-candidates/${id}/deny`, { method: 'POST' });
  assert.equal(result.status, 200);
  assert.equal(result.body.artistId, null);
  assert.equal(repo.getCandidate(id).status, 'denied');
  assert.deepEqual(repo.listSelection(), [owner, other].sort((a, b) => a - b));
});

test('549 split deny preserves prior selections without stacking the new artist when default pref is off', async t => {
  const { repo, base, owner, other } = await setup(t);
  const before = [...repo.listSelection()].sort((a, b) => a - b);
  const id = repo.addCandidate({ artistId: owner, platform: 'Y', accountUid: '83',
    displayName: 'guest', evidence: [{ kind: 'catalog_tag', tag: 'guest' }] });
  const result = await call(base, `/api/binding-candidates/${id}/deny`, {
    method: 'POST', body: { createIndependentArtist: true },
  });
  assert.equal(result.status, 200);
  const created = result.body.artistId;
  assert.notEqual(created, owner);
  assert.deepEqual(repo.listSelection(), before);
  assert.ok(repo.listSelection().includes(owner));
  assert.ok(repo.listSelection().includes(other));
});
