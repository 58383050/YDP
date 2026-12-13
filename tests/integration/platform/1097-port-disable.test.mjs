import assert from 'node:assert/strict';
import test from 'node:test';
import { call, pixivHomepage, startPlatformEnv } from './_fixture.js';

test('1097 disabling during 7912 verification prevents a late reactivation', async t => {
  const started = Promise.withResolvers();
  const release = Promise.withResolvers();
  const env = await startPlatformEnv(t, { request: async (_, { headers }) => {
    started.resolve();
    await release.promise;
    return { status: 200, body: pixivHomepage({ id: headers.cookie.includes('888_') ? '888' : '777', name: 'user' }) };
  } });
  env.repo.upsertAccount({ platform: 'P', accountUid: '777', platformUsername: 'old', now: 1 });
  const pending = env.login.importCookie('P', 'PHPSESSID=777_cookie', 7912);
  const other = env.login.importCookie('P', 'PHPSESSID=888_cookie', 7913);
  await started.promise;
  try {
    const disabled = await call(env.origin, 'POST', '/api/platform/accounts/P/777/disable', { confirm: true });
    assert.equal(disabled.status, 200);
  } finally {
    release.resolve();
  }
  assert.equal((await pending).reason, 'account_disabled');
  assert.equal(env.login.portCredentials(7912), null);
  assert.equal((await other).status, 'success');
  assert.equal(env.login.portCredentials(7913).accountUid, '888');
  assert.deepEqual(env.repo.listAccounts().map(a => a.accountUid), ['888']);
});
