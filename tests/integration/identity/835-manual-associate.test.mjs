// seq 835 / 537 / 538：用户主动「关联至画师」＝人工绑定并受保护。
// 裁定（补充裁决 1）：用户显式选择新建画师或关联已有画师，都应记为人工绑定（binding_origin=manual）；
// 后续软件自动发现仍按自动证据规则，不得改写人工行（人工优先）。
// 现状核对：/api/identify 的 resolve 路径走 autoAssociate → writeBinding origin:'auto'，
// 主动关联被记为 auto，不享受「人工不被自动覆盖」保护。
import test from 'node:test';
import assert from 'node:assert/strict';
import { identifyApp } from '../../unit/b12/_835-platform.js';
import { registerArtist, writeBinding, autoAssociate } from '../../../src/server/identity/binding.js';

async function post(base, body) {
  const res = await fetch(`${base}/api/identify`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res.json();
}

const PIXIV = { users: { 9001: { name: '画师甲' } } };

test('835 显式关联已有画师记人工绑定且不被后续自动识别改写', async (t) => {
  const { base, repo } = await identifyApp(t, { data: PIXIV });
  const artistId = registerArtist(repo);
  const result = await post(base, { uid: '9001', artistId });
  assert.equal(result.outcome, 'ok');
  const [account] = repo.listAccounts(artistId);
  assert.equal(account.binding_origin, 'manual', '显式关联必须记人工绑定，当前为 auto');
  assert.deepEqual([account.platform, account.accountUid], ['P', '9001']);

  // 后续自动发现（同账号、强证据）不得改写人工行：应 skipped 且留 auto_skipped_manual。
  const auto = autoAssociate(repo, {
    artistId, platform: 'P', accountUid: '9001', displayName: '画师甲',
    evidence: [{ kind: 'homepage_link', url: 'https://www.pixiv.net/users/9001' }],
  });
  assert.equal(auto.skipped, true, '自动识别必须跳过已人工绑定的账号');
  assert.equal(auto.reason, 'manual_binding_exists');
  assert.equal(repo.listAccounts(artistId).length, 1, '人工绑定不得被自动识别拆出新账号');
  assert.equal(repo.getAccount(account.id).binding_origin, 'manual', '人工行不得被改写');
});

test('835 显式新建画师（createArtist）同样记人工绑定', async (t) => {
  const { base, repo } = await identifyApp(t, { data: PIXIV });
  const result = await post(base, { uid: '9001', createArtist: true });
  assert.equal(result.outcome, 'ok');
  const [artist] = repo.listArtists();
  const [account] = repo.listAccounts(artist.id);
  assert.equal(account.binding_origin, 'manual', '用户主动新建画师导入应记人工绑定，当前为 auto');
});
