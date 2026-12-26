import assert from 'node:assert/strict';
import test from 'node:test';
import { httpGet } from '../../../src/server/platform/http-get.js';
import { call, pixivHomepage, startPlatformEnv } from './_fixture.js';
import { createAuthorization } from '../../../src/server/platform/authorization.js';

const loginPath = '/api/platform/login';
const portPath = '/api/platform/ports/7907/account';
const danbooru = { platform: 'D', accountUid: 'd1' };

test('1098 binds a saved account to a matching port and unbinds only the selected identity', async (t) => {
  const { origin, db, fakeD } = await startPlatformEnv(t);
  const send = (method, path, body) => call(origin, method, path, body);
  assert.equal((await send('POST', loginPath, { platform: 'D', cookie: 'DSESS=d-ok-1' })).json.status, 'success');
  assert.equal((await send('PUT', '/api/platform/ports/7911/account', danbooru)).status, 400);
  assert.equal((await send('PUT', '/api/platform/ports/9000/account', danbooru)).status, 404);
  assert.equal((await send('PUT', portPath, { ...danbooru, accountUid: 'missing' })).status, 404);
  const requests = fakeD.requests.length;
  assert.equal((await send('PUT', portPath, danbooru)).status, 200);
  assert.equal(fakeD.requests.length, requests);
  assert.equal((await send('GET', portPath)).json.accountUid, 'd1');
  const stored = db.prepare('SELECT saved_account_id, cipher, iv FROM port_account').get();
  assert.equal(stored.saved_account_id, db.prepare('SELECT id FROM platform_account').get().id);
  assert.equal(stored.cipher, null);
  assert.equal(stored.iv, null);
  assert.equal((await send('PUT', portPath, danbooru)).status, 200);
  const second = { ...danbooru, accountUid: 'd2' };
  assert.equal((await send('POST', loginPath, { platform: 'D', cookie: 'DSESS=d-ok-2' })).json.status, 'success');
  assert.equal((await send('PUT', portPath, second)).status, 409);
  assert.deepEqual((await send('POST', '/api/platform/accounts/D/d1/verify')).json, { ok: true });
  const accounts = (await send('GET', '/api/platform/accounts')).json;
  assert.equal(accounts.find(({ accountUid }) => accountUid === 'd1').loginState, 'valid');
  assert.equal(accounts.find(({ accountUid }) => accountUid === 'd2').loginState, 'valid');
  assert.equal((await send('DELETE', portPath, { ...danbooru, accountUid: 'd2' })).status, 409);
  assert.equal((await send('GET', portPath)).json.accountUid, 'd1');
  assert.equal((await send('DELETE', portPath, danbooru)).status, 200);
  assert.equal((await send('GET', portPath)).json, null);
  assert.equal((await send('GET', '/api/platform/accounts')).json[0].accountUid, 'd1');
  assert.deepEqual((await send('POST', '/api/platform/accounts/D/d1/verify')).json, { ok: true });
  assert.equal((await send('PUT', portPath, danbooru)).status, 200);
  assert.equal((await send('POST', '/api/platform/accounts/D/d1/disable', { confirm: true })).status, 200);
  assert.equal((await send('GET', portPath)).json, null);

  const pixiv = { platform: 'P', accountUid: '777' };
  const pixivPort = '/api/platform/ports/7911/account';
  assert.equal((await send('POST', loginPath, { platform: 'P', cookie: 'PHPSESSID=777_sid-ok-1' })).json.status, 'success');
  assert.equal((await send('PUT', portPath, pixiv)).status, 400);
  assert.equal((await send('PUT', pixivPort, pixiv)).status, 200);
  assert.equal((await send('GET', pixivPort)).json.accountUid, '777');
  assert.equal((await send('DELETE', pixivPort, pixiv)).status, 200);
  assert.equal((await send('GET', pixivPort)).json, null);
});

test('1098 port card opens the system browser and binds the verified platform session', async (t) => {
  const opened = [];
  const env = await startPlatformEnv(t, {
    openBrowser: (url) => opened.push(url),
    request: (url, { egress, ...options }) => httpGet(url, options),
  });
  const send = (method, path, body) => call(env.origin, method, path, body);
  const { json: flow } = await send('POST', portPath);
  const url = env.fakeD.origin + '/login';
  assert.deepEqual(opened, [url]);
  assert.equal((await send('POST', `${loginPath}/${flow.flowId}/reopen`)).status, 200);
  assert.deepEqual(opened, [url, url]);
  assert.equal((await send('POST', portPath, { flowId: flow.flowId, cookie: 'DSESS=d-ok-1' })).json.status, 'success');
  assert.equal((await send('GET', portPath)).json.accountUid, 'd1');
  assert.equal((await send('GET', '/api/platform/accounts')).json[0].loginState, 'valid');
});

test('1098 settings update and unlink the same UID imported on the card', async (t) => {
  const env = await startPlatformEnv(t, { request: (url, { egress, ...options }) => httpGet(url, options) });
  const send = (method, path, body) => call(env.origin, method, path, body);
  await send('POST', portPath, { cookie: 'DSESS=d-ok-1; scope=port' });
  await send('POST', loginPath, { platform: 'D', cookie: 'DSESS=d-ok-1' });
  const entry = (await send('GET', '/api/platform/ports')).json.find(({ port }) => port === 7907);
  assert.equal(entry.savedAccountUid, 'd1');
  assert.equal(env.login.portCredentials(7907).cookies, 'DSESS=d-ok-1');
  assert.equal((await send('DELETE', portPath, danbooru)).status, 200);
  assert.equal((await send('GET', portPath)).json, null);
  assert.equal((await send('PUT', portPath, danbooru)).status, 200);
});

test('1098 Pixiv qualification uses the credential of the displayed port account', async (t) => {
  const env = await startPlatformEnv(t, { request: async (_url, { headers }) => {
    const uid = /PHPSESSID=(\d+)_/.exec(headers.cookie)[1];
    return { status: 200, body: pixivHomepage({ id: uid, name: `user${uid}` }) };
  } });
  for (const uid of ['777', '888']) {
    const { json } = await call(env.origin, 'POST', loginPath, { platform: 'P', cookie: `PHPSESSID=${uid}_fixture` });
    assert.equal(json.status, 'success');
  }
  const path = '/api/platform/ports/7911/account';
  assert.equal((await call(env.origin, 'PUT', path, { platform: 'P', accountUid: '888' })).status, 200);
  const checks = [];
  const authorization = createAuthorization({ db: env.db, login: env.login, ports: { qualifyPort: (input) => checks.push(input) } });
  await authorization.qualifyPixivPorts();
  assert.deepEqual(checks.find(({ port }) => port === 7911), {
    port: 7911, accountUid: '888', cookies: 'PHPSESSID=888_fixture',
  });
});

test('1098 account login opens the system browser, supports reopen and cancel, and verifies the imported session through the selected port', async (t) => {
  const opened = [];
  const egresses = [];
  const env = await startPlatformEnv(t, {
    openBrowser: async (url) => { opened.push(url); },
    request: (url, { egress, ...options }) => {
      egresses.push(egress);
      return httpGet(url, options);
    },
  });
  const send = (method, path, body) => call(env.origin, method, path, body);
  const start = () => send('POST', loginPath, { platform: 'D', proxyPort: 7907 });
  assert.equal((await send('POST', loginPath, { platform: 'D', proxyPort: 7911 })).status, 400);
  const { json: first } = await start();
  const url = `${env.fakeD.origin}/login`;
  assert.equal(first.loginUrl, url);
  assert.deepEqual(opened, [url]);
  const flowPath = `${loginPath}/${first.flowId}`;
  assert.equal((await send('POST', `${flowPath}/reopen`)).status, 200);
  assert.deepEqual(opened, [url, url]);
  assert.equal((await send('DELETE', flowPath)).status, 200);
  assert.equal((await send('POST', `${flowPath}/reopen`)).status, 409);
  assert.equal((await send('POST', loginPath, { platform: 'D', flowId: first.flowId, cookie: 'DSESS=d-ok-1' })).status, 409);
  const { json: second } = await start();
  assert.notEqual(second.flowId, first.flowId);
  assert.equal((await send('POST', loginPath, { platform: 'D', flowId: second.flowId, cookie: 'DSESS=d-ok-1' })).json.status, 'success');
  assert.deepEqual(egresses, [{ kind: 'port', port: 7907 }]);
  assert.equal((await send('GET', '/api/platform/accounts')).json[0].accountUid, 'd1');
  assert.equal((await send('GET', portPath)).json, null);
});

test('1098 keeps the link if the system browser fails and discards verification after cancellation', async (t) => {
  const verifying = Promise.withResolvers();
  const release = Promise.withResolvers();
  let opens = 0;
  const env = await startPlatformEnv(t, {
    openBrowser: async () => {
      if (++opens === 1) throw new Error('OS handler unavailable');
    },
    request: async (url, options) => {
      verifying.resolve();
      await release.promise;
      return httpGet(url, options);
    },
  });
  const send = (method, path, body) => call(env.origin, method, path, body);
  const { json: flow } = await send('POST', loginPath, { platform: 'D' });
  assert.equal(flow.status, 'awaiting');
  assert.equal(flow.loginUrl, env.fakeD.origin + '/login');
  assert.equal(flow.openError, 'browser_launch_failed');
  const path = `${loginPath}/${flow.flowId}`;
  assert.equal((await send('POST', `${path}/reopen`)).json.openError, undefined);
  const pending = send('POST', loginPath, { platform: 'D', flowId: flow.flowId, cookie: 'DSESS=d-ok-1' });
  await verifying.promise;
  try {
    assert.equal((await send('DELETE', path)).json.reason, 'cancelled');
  } finally {
    release.resolve();
  }
  assert.equal((await pending).json.status, 'failed');
  assert.deepEqual((await send('GET', '/api/platform/accounts')).json, []);
});

test('1098 bound port rejects card import and unscoped logout until explicit unbind', async (t) => {
  const env = await startPlatformEnv(t, { request: (url, { egress, ...options }) => httpGet(url, options) });
  const send = (method, body) => call(env.origin, method, portPath, body);
  await call(env.origin, 'POST', loginPath, { platform: 'D', cookie: 'DSESS=d-ok-1' });
  assert.equal((await send('PUT', danbooru)).status, 200);
  for (const body of [{ cookie: 'DSESS=d-ok-1' }, { cookie: 'DSESS=d-ok-2' }, undefined]) {
    assert.equal((await send('POST', body)).status, 409);
  }
  assert.equal((await send('DELETE')).status, 409);
  await assert.rejects(env.login.importCookie('D', 'DSESS=d-ok-2', 7907), /port_account_occupied/);
  assert.equal(env.repo.readPortAccount(7907).savedAccountId, env.repo.findActiveAccount('D', 'd1').id);
  assert.equal((await send('DELETE', danbooru)).status, 200);
  assert.equal((await send('POST', { cookie: 'DSESS=d-ok-2' })).json.status, 'success');
});

test('1098 7912 updates the shared Pixiv credential and 7911–7914 all bind saved UIDs', async (t) => {
  const env = await startPlatformEnv(t, { request: async (_url, { headers }) => {
    const id = /PHPSESSID=([0-9]+)_/.exec(headers.cookie)[1];
    return { status: 200, body: pixivHomepage({ id, name: id }) };
  } });
  const path = (port) => '/api/platform/ports/' + port + '/account';
  const send = (method, url, body) => call(env.origin, method, url, body);
  await send('POST', loginPath, { platform: 'P', cookie: 'PHPSESSID=777_settings' });
  await send('PUT', path(7911), { platform: 'P', accountUid: '777' });
  for (const [port, uid] of [[7912, '777'], [7913, '888'], [7914, '999']]) {
    assert.equal((await send('POST', path(port), { cookie: 'PHPSESSID=' + uid + '_local' })).json.status, 'success');
  }
  const summary = (await send('GET', '/api/platform/ports')).json.filter(p => p.port >= 7911 && p.port <= 7915);
  assert.deepEqual(summary.map(p => [p.port, p.savedAccountUid]), [
    [7911, '777'], [7912, '777'], [7913, '888'], [7914, '999'], [7915, null],
  ]);
  const accounts = (await send('GET', '/api/platform/accounts')).json;
  assert.deepEqual(accounts.map(a => [a.accountUid, a.loginState]), [['777', 'valid'], ['888', 'valid'], ['999', 'valid']]);
  for (const port of [7911, 7912, 7913, 7914]) {
    assert.equal((await send('GET', path(port))).json.savedLoginState, 'valid');
  }
  assert.equal(env.login.cookiesFor('P', '777'), 'PHPSESSID=777_local');
  assert.equal(env.login.portCredentials(7911).cookies, 'PHPSESSID=777_local');
  assert.equal(env.db.prepare('SELECT count(*) n FROM port_account WHERE cipher IS NOT NULL OR iv IS NOT NULL').get().n, 0);
  await send('POST', '/api/platform/accounts/P/777/disable', { confirm: true });
  assert.equal((await send('GET', path(7911))).json, null);
  assert.equal((await send('GET', path(7912))).json, null);
  assert.equal(env.login.portCredentials(7913).accountUid, '888');
});

test('1098 a failed 7912 binding rolls back UID, credential and verified state together', async t => {
  const env = await startPlatformEnv(t, { request: (url, { egress, ...options }) => httpGet(url, options) });
  env.db.exec("CREATE TRIGGER abort_bind BEFORE INSERT ON port_account BEGIN SELECT RAISE(ABORT, 'blocked'); END");
  const result = await call(env.origin, 'POST', '/api/platform/ports/7912/account', { cookie: 'PHPSESSID=777_sid-ok-1' });
  assert.equal(result.json.status, 'failed');
  assert.deepEqual(env.repo.listAccounts(), []);
  assert.equal(env.db.prepare('SELECT COUNT(*) n FROM platform_credential').get().n, 0);
  assert.equal(env.login.portCredentials(7912), null);
});
