// B12 M1 F-03：PF-011 P 旧浏览器认证及统一登录入口。真路由启动 P 登录流程，
// 假站点在受控窗口落点给出 cookie/UID，断言真实流程从 awaiting→success、
// 账号状态由 unknown→valid、凭据仅密文落库；不使用手贴 cookie 旁路。
import test from 'node:test';
import assert from 'node:assert/strict';
import { call, startPlatformEnv } from '../platform/_fixture.js';

async function awaitSuccess(env, flowId) {
  const started = Date.now();
  for (;;) {
    const res = await call(env.origin, 'GET', `/api/platform/login/${flowId}`);
    assert.equal(res.status, 200);
    if (res.json.status !== 'awaiting' && res.json.status !== 'verifying') return res.json;
    assert.ok(Date.now() - started < 3000, 'P 登录流程未在 3s 内收口');
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

test('839 P 旧浏览器认证走统一入口成功后账号状态转 valid 且凭据为密文', async (t) => {
  const env = await startPlatformEnv(t);
  const started = await call(env.origin, 'POST', '/api/platform/login', { platform: 'P' });
  assert.equal(started.status, 200);
  assert.equal(started.json.platform, 'P');
  assert.ok(['awaiting', 'verifying', 'success'].includes(started.json.status));
  const flow = await awaitSuccess(env, started.json.flowId);
  assert.deepEqual(
    { status: flow.status, platform: flow.platform },
    { status: 'success', platform: 'P' },
  );
  assert.ok(env.fakeP.requests.some((request) => request.path === '/login.php'), '统一入口打开 P 登录页');
  assert.ok(env.fakeP.requests.some((request) => request.path === '/ajax/user/777/profile'), '统一入口在线校验 UID');

  const accounts = await call(env.origin, 'GET', '/api/platform/accounts');
  assert.equal(accounts.status, 200);
  assert.deepEqual(
    accounts.json.map((account) => [account.platform, account.accountUid, account.loginState]),
    [['P', '777', 'valid']],
  );
  const credential = env.db.prepare('SELECT cipher, iv FROM platform_credential').get();
  assert.ok(credential && credential.cipher && credential.iv, '凭据落库但不含明文 cookie');
  assert.equal(credential.cipher.includes('PHPSESSID=sid-ok-1'), false);
});
