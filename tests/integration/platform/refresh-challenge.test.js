// seq 835 / 946⑤：站点 challenge 不得冒充账号登录失效，也不得覆盖既有 403/429 分类。
// refresh 只在 requires_login 时失效会话；403/429 保留原状态码分类与冷却语义。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { usableSession } from '../../../src/server/platform/sessions.js';
import { outcomeFromResponse } from '../../../src/server/platform/failure.js';
import { identityFixture } from '../identity/_fixture.js';
import { mockEgress, postJson, startIdentifyApp } from '../b12/_identify-harness.js';
import { registerArtist } from '../../../src/server/identity/binding.js';
import { loginAndWait, profileAllRequests, setup } from './_refresh-helpers.js';

test('835/946⑤ 403+challenge 保留 http_403：不失效会话、不发 login_invalidated', async (t) => {
  const env = await setup(t, { illustIds: [1, 2] });
  await loginAndWait(env.login);
  env.governor.writeResponse('pixiv-profile-all', 'pixiv-profile-all-777', { illustIds: ['1', '2'] });
  env.fakeP.state.profileAllChallenge = 403;
  const summary = await env.refresh.startRound().done;

  assert.equal(outcomeFromResponse({
    status: 403,
    headers: { cfMitigated: 'challenge' },
  }), 'http_403');
  assert.deepEqual(summary.pending, [{ accountUid: '777', reason: 'http_403' }]);
  assert.equal(env.facts.some((fact) => fact.detail.type === 'login_invalidated'), false);
  assert.notEqual(usableSession('P'), null, '403+challenge 不得清除授权会话');
});

test('835/946⑤ 429+challenge 保留 http_429：Retry-After 登记池冷却', async (t) => {
  const env = await setup(t, { illustIds: [1, 2] });
  await loginAndWait(env.login);
  env.governor.writeResponse('pixiv-profile-all', 'pixiv-profile-all-777', { illustIds: ['1', '2'] });
  env.fakeP.state.profileAllChallenge = 429;
  const summary = await env.refresh.startRound().done;

  assert.equal(outcomeFromResponse({
    status: 429,
    headers: { cfMitigated: 'challenge' },
  }), 'http_429');
  assert.deepEqual(summary.pending, [{ accountUid: '777', reason: 'http_429' }]);
  // 首次 429 登记冷却；冷却到期同轮重试一次（G-CAND-96），仍 429 后交退避。
  assert.deepEqual(env.pool.cooled, [{ port: 0, ms: 2000 }, { port: 0, ms: 2000 }]);
  assert.notEqual(usableSession('P'), null, '429+challenge 不得清除授权会话');
  assert.equal(profileAllRequests(env.fakeP).length, 2, '429 同轮重试一次，不换口、不齐射');
});

test('835/946⑤ 200+challenge 分类为受限临时故障且作品识别不写绑定', async (t) => {
  const { repo, db } = identityFixture(t);
  const agent = mockEgress(t);
  agent.get('https://www.pixiv.net').intercept({ path: '/ajax/illust/555' }).reply(
    200,
    JSON.stringify({ error: false, body: { id: 555, userId: 9001, userName: '画师甲' } }),
    { headers: { 'content-type': 'application/json', 'cf-mitigated': 'challenge' } },
  );
  const port = await startIdentifyApp(t, { repo, db }, 'https://www.pixiv.net');
  const artistId = registerArtist(repo);
  const result = await postJson(port, { pid: '555', artistId });
  assert.equal(outcomeFromResponse({
    status: 200,
    headers: { cfMitigated: 'challenge' },
  }), 'http_403');
  assert.equal(result.body.outcome, 'uncertain');
  assert.deepEqual(result.body.candidates, []);
  assert.deepEqual(repo.listAllAccounts(), []);
});
