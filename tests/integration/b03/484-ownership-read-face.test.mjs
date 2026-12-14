// 484（G-CAND-505）：画师另一账号独立核实 UID 后才允许画师级关联及合法继承。
// 缺口＝账号级继承读面 effectiveOwnership 生产消费方 0（读时派生规格在册、无生产读链）。
// 本用例核：生效归属读面按现行绑定读时派生（解除绑定即归零、不回写归属行），
// 并有真实 UI 调用方（ReviewItem.vue 展示作品归属时调用该读面）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { attributionServerFixture, startServer, call } from '../attribution/_fixture.js';
import { registerArtist, unbindAccount } from '../../../src/server/identity/binding.js';
import { receive, decide } from '../attribution/_decide-helpers.js';

test('484 生效归属读面：账号级继承读时派生，解除绑定后 boundAccounts 归零且不回写', async (t) => {
  const { routes, identityRepo, attributionRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const artist = registerArtist(identityRepo);
  // 经真实结论路径建立归属与参与关系（不直写 SQL）
  const { item } = await receive(base, 'work_owner_pending', '58006', { evidence: [{ type: 'source', sourceId: 'y:58006' }] });
  const confirmed = await decide(base, item.id, {
    verdict: 'confirm',
    payload: { mainArtistId: artist, participants: [artist] },
  });
  assert.equal(confirmed.status, 200);
  // 画师另一账号：经 #2/#4 人工确认后建立账号级绑定
  const accountItem = await receive(base, 'account_ownership', 'u-58006');
  const bound = await decide(base, accountItem.item.id, {
    verdict: 'confirm',
    payload: { artistId: artist, platform: 'p', accountUid: 'u-58006' },
  });
  assert.equal(bound.status, 200);
  const accountId = bound.body.decision.payload.accountId;

  const view = await call(base, '/api/attribution/works/58006/ownership');
  assert.equal(view.status, 200);
  assert.equal(view.body.pid, 58006);
  assert.equal(view.body.mainArtist.artistId, artist);
  assert.equal(view.body.mainArtist.boundAccounts, 1);
  assert.equal(view.body.mainArtist.status, identityRepo.getArtist(artist).status); // 状态如实反映
  assert.deepEqual(view.body.participants.map((p) => p.artistId), [artist]);
  assert.equal(view.body.participants[0].boundAccounts, 1);
  assert.equal(view.body.pLinkState, 'none');

  // 解除账号绑定 → 读面立即反映（继承读时派生，无需回写）
  unbindAccount(identityRepo, accountId);
  const after = await call(base, '/api/attribution/works/58006/ownership');
  assert.equal(after.status, 200);
  assert.equal(after.body.mainArtist.boundAccounts, 0);
  assert.equal(after.body.participants[0].boundAccounts, 0);
  // 归属事实本身不回写（账号解绑不改变作品主作者）
  assert.equal(attributionRepo.getAttribution(58006).mainArtistId, artist);
});

test('484 读面无归属行时如实为空，不编造主作者', async (t) => {
  const { routes } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const res = await call(base, '/api/attribution/works/58999/ownership');
  assert.equal(res.status, 200);
  assert.equal(res.body.mainArtist, null);
  assert.deepEqual(res.body.participants, []);
  assert.equal(res.body.pLinkState, 'none');
  const bad = await call(base, '/api/attribution/works/abc/ownership');
  assert.equal(bad.status, 400);
});

test('484 生效归属读面有真实 UI 调用方（展示作品归属时调用，不是无调用方公开面）', () => {
  const src = readFileSync('src/web/review/EvidencePanel.vue', 'utf8');
  assert.match(src, /\/api\/attribution\/works\/\$\{[^}]+\}\/ownership/);
  assert.match(src, /data-testid="review-ownership"/);
  // 该面板由审核单卡片实际挂载（ReviewItem → EvidencePanel），调用点在真实渲染链上。
  assert.match(readFileSync('src/web/review/ReviewItem.vue', 'utf8'), /<EvidencePanel\b/);
});
