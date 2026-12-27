import test from 'node:test';
import assert from 'node:assert/strict';
import { identityFixture } from './_fixture.js';
import { archiveAccount, restoreAccount, writeBinding } from '../../../src/server/identity/binding.js';

test('544 561 617 旧归属或归档期间的全量完成回写不得跳过新归属的首轮', t => {
  const { repo } = identityFixture(t);
  const original = repo.createArtist();
  const next = repo.createArtist();
  const input = { platform: 'P', accountUid: '9001', displayName: '甲' };
  const before = writeBinding(repo, { ...input, artistId: original }).account;
  const moved = writeBinding(repo, { ...input, artistId: next }).account;
  assert.equal(moved.id, before.id);
  assert.equal(moved.artist_id, next);
  repo.setAccountFirstFullDone(before.id, true, before);
  assert.equal(repo.getAccount(moved.id).first_full_done, 0);

  archiveAccount(repo, moved.id, { confirmed: true });
  repo.setAccountFirstFullDone(moved.id, true, moved);
  assert.equal(repo.getAccount(moved.id).first_full_done, 0);
  const active = restoreAccount(repo, moved.id).account;
  assert.equal(active.first_full_done, 0);
  repo.setAccountFirstFullDone(active.id, true, active);
  assert.equal(repo.getAccount(active.id).first_full_done, 1);
});
