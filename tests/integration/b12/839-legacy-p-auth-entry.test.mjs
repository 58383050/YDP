import test from 'node:test';
import assert from 'node:assert/strict';
import { call, startPlatformEnv } from '../platform/_fixture.js';

test('839 Pixiv system browser sign-in verifies identity before encrypting credentials', async (t) => {
  const opened = [];
  const env = await startPlatformEnv(t, { openBrowser: (url) => { opened.push(url); } });
  const started = await call(env.origin, 'POST', '/api/platform/login', { platform: 'P' });
  assert.equal(started.status, 200);
  assert.equal(started.json.platform, 'P');
  assert.ok(['awaiting', 'verifying', 'success'].includes(started.json.status));
  const { json: flow } = await call(env.origin, 'POST', '/api/platform/login', {
    platform: 'P', flowId: started.json.flowId, cookie: 'PHPSESSID=777_sid-ok-1',
  });
  assert.deepEqual(
    { status: flow.status, platform: flow.platform },
    { status: 'success', platform: 'P' },
  );
  assert.deepEqual(opened, [env.fakeP.origin + '/login.php']);
  assert.ok(env.fakeP.requests.some((request) => request.path === '/'), '统一入口在线校验 UID');

  const accounts = await call(env.origin, 'GET', '/api/platform/accounts');
  assert.equal(accounts.status, 200);
  assert.deepEqual(
    accounts.json.map((account) => [account.platform, account.accountUid, account.loginState]),
    [['P', '777', 'valid']],
  );
  const credential = env.db.prepare('SELECT cipher, iv FROM platform_credential').get();
  assert.ok(credential && credential.cipher && credential.iv, '凭据落库但不含明文 cookie');
  assert.equal(credential.cipher.includes('PHPSESSID=777_sid-ok-1'), false);
});
