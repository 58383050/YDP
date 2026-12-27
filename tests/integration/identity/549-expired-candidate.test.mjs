// seq 549：过期候选保护。split-candidate 在异步核实作品期间若候选已变化，
// 必须拒绝本次拆分并抛 source_changed / candidate_changed，不迁图、不改绑定。
import test from 'node:test';
import assert from 'node:assert/strict';
import { A, makeFolder, libraryFixture } from '../library/_fixture.js';
import { splitCandidate } from '../../../src/server/identity/split-candidate.js';

async function setup(t) {
  const { db, identityRepo: repo, services: library, libraryRoot } = libraryFixture(t);
  makeFolder(libraryRoot, 'home', { 'yande.re 912 guest.jpg': A });
  await library.verifyAtStartup();
  return { db, repo, library, libraryRoot, owner: library.repo.findFolderByRelPath('home').artist_id };
}

function options(s, platformClient, assignOwner = () => {}, id) {
  return { repo: s.repo, db: s.db, library: s.library, platformClient, assignOwner, id };
}

function yClient(mutate) {
  return () => ({
    fetchPostTags: async ({ id }) => {
      mutate?.();
      return { ok: true, orderedTags: ['guest'], tags: { guest: 'artist' }, work: { originUrl: `https://yande.re/post/show/${id}` } };
    },
  });
}

test('549 a manual_split candidate that is no longer pending is refused as source_changed', async t => {
  const s = await setup(t);
  const person = s.repo.addAccount({ artistId: s.owner, platform: 'Y', accountUid: '82',
    displayName: 'guest', origin: 'manual', evidence: [{ kind: 'catalog_tag', tag: 'guest' }] });
  const home = s.repo.addAccount({ artistId: s.owner, platform: 'Y', accountUid: '81',
    displayName: 'home', origin: 'auto', evidence: [{ kind: 'catalog_tag', tag: 'home' }] });
  const id = s.repo.addCandidate({ artistId: s.owner, platform: 'Y', accountUid: '82',
    displayName: 'guest', evidence: [{ kind: 'manual_split', accountId: person, homeId: home,
      homeTag: 'home' }] });
  s.repo.setCandidateStatus(id, 'denied');
  await assert.rejects(
    splitCandidate(options(s, yClient(), () => {}, id)),
    (err) => {
      assert.equal(err.status, 409);
      assert.equal(err.message, 'source_changed');
      return true;
    },
  );
  assert.equal(s.repo.getCandidate(id).status, 'denied');
  assert.equal(s.repo.listArtists().length, 1);
});

test('549 a candidate changed during async work verification is refused as candidate_changed', async t => {
  const s = await setup(t);
  const id = s.repo.addCandidate({ artistId: s.owner, platform: 'Y', accountUid: '82',
    displayName: 'guest', evidence: [{ kind: 'catalog_tag', tag: 'guest' },
      { kind: 'split_work', source: 'Y', workId: '912' }] });
  const before = JSON.stringify(s.repo.getCandidate(id));
  await assert.rejects(
    splitCandidate(options(s, yClient(() => {
      s.repo.updateCandidate(id, { displayName: 'stale', evidence: s.repo.getCandidate(id).evidence });
    }), () => {}, id)),
    (err) => {
      assert.equal(err.status, 409);
      assert.equal(err.message, 'candidate_changed');
      return true;
    },
  );
  assert.notEqual(JSON.stringify(s.repo.getCandidate(id)), before);
  assert.equal(s.repo.listArtists().length, 1);
  assert.equal(s.repo.listAccounts(s.owner).length, 0);
});
