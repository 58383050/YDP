// R-10 §二.5/6：member.php 只提取 UID；解析成功不等于账号健康，生产入口自己经 P 画师接口
// /ajax/user/<uid>?full=1 核对，核对失败保留未知。测试经真实 POST /api/identify 与真实 httpGet，
// 不手工把解析结果交给另一个探测器。
import test from 'node:test';
import assert from 'node:assert/strict';
import { identityFixture } from '../identity/_fixture.js';
import { mockEgress, postJson, startIdentifyApp } from './_identify-harness.js';

const PIXIV = 'https://www.pixiv.net';
const MEMBER = '/member.php?id=18026';
const P_API = '/ajax/user/18026?full=1';

function interceptMember(agent) {
  const pool = agent.get(PIXIV);
  pool.intercept({ path: MEMBER }).reply(200, '<html>member page</html>', {
    headers: { 'content-type': 'text/html' },
  });
  return pool;
}

// 旧主页实测会 302 到本地化主页；核对义务不得因跳转而丢失（F-02）。
function interceptMemberRedirect(agent, to, apiStatus, apiBody = '') {
  const pool = agent.get(PIXIV);
  pool.intercept({ path: MEMBER }).reply(302, '', {
    headers: { location: `${PIXIV}${to}` },
  });
  pool.intercept({ path: to }).reply(200, '<html>profile</html>', {
    headers: { 'content-type': 'text/html' },
  });
  pool.intercept({ path: P_API }).reply(apiStatus, apiBody, {
    headers: { 'content-type': 'application/json' },
  });
  return pool;
}

test('831 member.php 取到 UID 后生产入口核对 P 画师接口 /ajax/user/<uid>?full=1', async (t) => {
  const { repo, db } = identityFixture(t);
  const agent = mockEgress(t);
  const pool = interceptMember(agent);
  pool.intercept({ path: P_API }).reply(
    200,
    JSON.stringify({ error: false, body: { userId: 18026, name: 'sample' } }),
    { headers: { 'content-type': 'application/json' } },
  );
  const port = await startIdentifyApp(t, { repo, db }, PIXIV);

  const result = await postJson(port, { url: `${PIXIV}${MEMBER}` });
  assert.equal(result.status, 200);
  assert.equal(result.body.outcome, 'ok');
  assert.equal(result.body.candidates[0].platform, 'P');
  assert.equal(result.body.candidates[0].accountUid, '18026');
  // R-02 / F-01：真实主页经 P 画师接口核对确认唯一画师＝明确证据，不再退化为人工队列。
  assert.equal(result.body.candidates[0].strength, 'strong');
  assert.equal(result.body.candidates[0].evidence[0].kind, 'homepage_link');
  assert.equal(
    agent.pendingInterceptors().some((interceptor) => interceptor.path === P_API),
    false,
    '生产入口真实调用了 P 画师接口',
  );
  assert.deepEqual(repo.listAllAccounts(), []);
});

test('831 P 画师接口失败保留未知（不产出候选、不写账号）', async (t) => {
  const { repo, db } = identityFixture(t);
  const agent = mockEgress(t);
  const pool = interceptMember(agent);
  pool.intercept({ path: P_API }).reply(500, '');
  const port = await startIdentifyApp(t, { repo, db }, PIXIV);

  const result = await postJson(port, { url: `${PIXIV}${MEMBER}` });
  assert.equal(result.status, 200);
  assert.equal(result.body.outcome, 'uncertain');
  assert.deepEqual(result.body.candidates, []);
  assert.deepEqual(repo.listAllAccounts(), []);
});

test('831 P 画师接口 challenge 保留未知', async (t) => {
  const { repo, db } = identityFixture(t);
  const agent = mockEgress(t);
  const pool = interceptMember(agent);
  pool.intercept({ path: P_API }).reply(403, '', { headers: { 'cf-mitigated': 'challenge' } });
  const port = await startIdentifyApp(t, { repo, db }, PIXIV);

  const result = await postJson(port, { url: `${PIXIV}${MEMBER}` });
  assert.equal(result.status, 200);
  assert.equal(result.body.outcome, 'uncertain');
  assert.deepEqual(result.body.candidates, []);
});

test('831 member.php 302 到 /en/users/<uid> 后仍核对 P 画师接口', async (t) => {
  const { repo, db } = identityFixture(t);
  const agent = mockEgress(t);
  interceptMemberRedirect(
    agent,
    '/en/users/18026',
    200,
    JSON.stringify({ error: false, body: { userId: 18026, name: 'sample' } }),
  );
  const port = await startIdentifyApp(t, { repo, db }, PIXIV);

  const result = await postJson(port, { url: `${PIXIV}${MEMBER}` });
  assert.equal(result.status, 200);
  assert.equal(result.body.outcome, 'ok');
  assert.equal(result.body.candidates[0].accountUid, '18026');
  assert.equal(
    agent.pendingInterceptors().some((interceptor) => interceptor.path === P_API),
    false,
    '跳转后生产入口仍真实调用了 P 画师接口',
  );
});

test('831 member.php 302 后 P 画师接口失败保留未知', async (t) => {
  const { repo, db } = identityFixture(t);
  const agent = mockEgress(t);
  interceptMemberRedirect(agent, '/en/users/18026', 500);
  const port = await startIdentifyApp(t, { repo, db }, PIXIV);

  const result = await postJson(port, { url: `${PIXIV}${MEMBER}` });
  assert.equal(result.status, 200);
  assert.equal(result.body.outcome, 'uncertain');
  assert.deepEqual(result.body.candidates, []);
  assert.deepEqual(repo.listAllAccounts(), []);
});

test('831 member.php 302 后 P 画师接口 challenge 保留未知', async (t) => {
  const { repo, db } = identityFixture(t);
  const agent = mockEgress(t);
  const pool = agent.get(PIXIV);
  pool.intercept({ path: MEMBER }).reply(302, '', {
    headers: { location: `${PIXIV}/en/users/18026` },
  });
  pool.intercept({ path: '/en/users/18026' }).reply(200, '<html>profile</html>', {
    headers: { 'content-type': 'text/html' },
  });
  pool.intercept({ path: P_API }).reply(403, '', { headers: { 'cf-mitigated': 'challenge' } });
  const port = await startIdentifyApp(t, { repo, db }, PIXIV);

  const result = await postJson(port, { url: `${PIXIV}${MEMBER}` });
  assert.equal(result.status, 200);
  assert.equal(result.body.outcome, 'uncertain');
  assert.deepEqual(result.body.candidates, []);
});

test('831 member.php 302 到不同 UID：不能确认同一主体，保留未知', async (t) => {
  const { repo, db } = identityFixture(t);
  const agent = mockEgress(t);
  const pool = agent.get(PIXIV);
  pool.intercept({ path: MEMBER }).reply(302, '', {
    headers: { location: `${PIXIV}/en/users/99999` },
  });
  pool.intercept({ path: '/en/users/99999' }).reply(200, '<html>other</html>', {
    headers: { 'content-type': 'text/html' },
  });
  pool.intercept({ path: P_API }).reply(200, '');
  pool.intercept({ path: '/ajax/user/99999?full=1' }).reply(200, '');
  const port = await startIdentifyApp(t, { repo, db }, PIXIV);

  const result = await postJson(port, { url: `${PIXIV}${MEMBER}` });
  assert.equal(result.status, 200);
  assert.equal(result.body.outcome, 'uncertain');
  assert.deepEqual(result.body.candidates, []);
  const pending = agent.pendingInterceptors().map((interceptor) => interceptor.path);
  assert.ok(pending.includes(P_API), '入口 UID 未被核对');
  assert.ok(pending.includes('/ajax/user/99999?full=1'), '终点 UID 未被核对');
});
