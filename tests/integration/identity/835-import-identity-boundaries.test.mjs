import test from 'node:test';
import assert from 'node:assert/strict';
import { identifyApp } from '../../unit/b12/_835-platform.js';
import { postJson } from '../b12/_identify-harness.js';
import { identityFixture } from './_fixture.js';
import { createIdentifyRoutes } from '../../../src/server/identity/identify.js';
import { createCandidateReads } from '../../../src/server/identity/candidate-reads.js';
import { finishCandidateReview } from '../../../src/server/identity/candidate-review.js';
import { createSociety } from '../../../src/server/identity/societies.js';
import { autoAssociate, denyCandidate, registerArtist, writeBinding } from '../../../src/server/identity/binding.js';

test('835 538 选中检索结果期间同一账号已由自动发现写入，人工确认仍生效且不重建', async t => {
  const { base, repo } = await identifyApp(t, { data: { users: { 9001: { name: '画师甲' } } } });
  const artistId = registerArtist(repo);
  const post = body => postJson(new URL(base).port, { uid: '9001', ...body });
  const preview = await post({});
  assert.equal(preview.body.outcome, 'ok');
  const [candidate] = preview.body.candidates;
  const { account } = autoAssociate(repo, { ...candidate, artistId });
  assert.equal(account.binding_origin, 'auto');
  repo.setAccountFirstFullDone(account.id, true, account);
  const sibling = autoAssociate(repo, {
    artistId, platform: 'P', accountUid: '9002', displayName: '另一账号',
    evidence: [{ kind: 'homepage_link', url: 'https://www.pixiv.net/users/9002' }],
  }).account;

  const result = await post({ artistId });
  assert.equal(result.status, 200);
  assert.equal(result.body.candidates[0].account.id, account.id);
  assert.deepEqual(repo.listAccounts(artistId).map(a => [a.id, a.binding_origin, a.first_full_done]), [
    [account.id, 'manual', 1], [sibling.id, 'auto', 0],
  ]);
  assert.equal(repo.isSelected(artistId), false);
  assert.equal(autoAssociate(repo, { ...candidate, artistId }).reason, 'manual_binding_exists');
});

test('551 835 同站第二账号导入被拒保留人工归属、勾选和完成位', async t => {
  const { base, repo } = await identifyApp(t, {
    data: { yArtists: { second: { id: 502, name: 'second' } } },
  });
  const artistId = registerArtist(repo, { selected: true });
  const { account } = writeBinding(repo, { artistId, platform: 'Y', accountUid: '501', displayName: 'first' });
  repo.setAccountFirstFullDone(account.id, true, account);
  const before = repo.listAllAccounts();
  const result = await postJson(new URL(base).port, { yTag: 'second', artistId });
  assert.equal(result.status, 409);
  assert.equal(result.body.error, '一个画师文件夹仅支持绑定一条类danbooru建表结果');
  assert.deepEqual(repo.listAllAccounts(), before);
  assert.deepEqual(repo.listSelection(), [artistId]);
  assert.equal(repo.currentName(artistId), 'first');
  assert.deepEqual(repo.listArtistCandidates(artistId), []);
});

test('1046 835 合作署名待核只通知未绑定个人，否认后原候选不再通知', async t => {
  const { db, repo } = identityFixture(t);
  const artistId = registerArtist(repo);
  writeBinding(repo, { artistId, platform: 'Y', accountUid: '501', displayName: 'first' });
  const client = {
    origin: 'https://yande.re',
    fetchPostTags: async () => ({ ok: true, tags: { first: 'artist', second: 'artist', press: 'circle' } }),
    fetchArtist: async name => ({ ok: true, artist: { id: name === 'first' ? '501' : '502', name } }),
  };
  const [route] = createIdentifyRoutes({ repo, clientFor: () => client });
  const url = 'https://yande.re/post/show/777';
  const result = await route.handler({ body: { url, artistId } });
  assert.equal(result.outcome, 'ok');
  const reads = createCandidateReads(db);
  assert.deepEqual(reads.listPending(), []);
  finishCandidateReview(repo, artistId);
  const pending = reads.listPending();
  assert.deepEqual(pending.map(row => row.preview.accountUid), ['502']);
  denyCandidate(repo, pending[0].id);
  assert.equal(repo.getCandidate(pending[0].id).status, 'denied');
  assert.deepEqual(repo.listAccounts(artistId).map(row => row.accountUid), ['501']);
  assert.deepEqual(reads.listPending(), [], '不得通知已否认或已绑定的同一账号');
});

for (const input of [{ dTag: 'press' }, { url: 'https://danbooru.donmai.us/posts?tags=press' }]) {
  test('472 835 已确认 Y 社团经 D 标签入口不能变成个人账号 ' + Object.keys(input)[0], async t => {
    const { base, repo } = await identifyApp(t, {
      data: { dArtists: { press: { id: 82, name: 'press' } } },
    });
    createSociety(repo, { name: 'press', evidence: [{ kind: 'site_circle', key: 'Y:1' }] });
    const post = body => postJson(new URL(base).port, { ...input, ...body });
    const preview = await post({});
    assert.equal(preview.body.outcome, 'ok');
    assert.equal(preview.body.candidates[0].displayName, 'press');
    const imported = await post({ createArtist: true });
    assert.equal(imported.status, 200);
    assert.deepEqual(repo.listAllAccounts(), []);
    assert.equal(repo.listSocieties().length, 1);
    for (const row of repo.listArtists()) assert.deepEqual(repo.listArtistCandidates(row.id), []);
  });
}
