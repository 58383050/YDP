import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startPlatformEnv, call } from './_fixture.js';
import { startApp } from '../settings/_app-process.mjs';
import { loadLocalCredentialKey } from '../../../src/server/credential-key.js';
import { httpGet } from '../../../src/server/platform/http-get.js';
import { invalidateSession, usableSession } from '../../../src/server/platform/sessions.js';
import { platformFactsFile } from '../../../src/server/wiring/login-facts.js';
import { encryptCredential } from '../../../src/server/platform/accounts/credential-cipher.js';

const accountPath = '/api/platform/login';
const portPath = (port) => `/api/platform/ports/${port}/account`;
const cookie = 'DSESS=d-ok-1; preference=a=b';
const portCookie = 'DSESS=d-ok-1; preference=port';
const importAccount = (env, value) => call(env.origin, 'POST', accountPath, { platform: 'D', cookie: value });
const importPort = (env, port, value) => call(env.origin, 'POST', portPath(port), { cookie: value });

test('1098 Danbooru cookie import encrypts one shared credential and restores it from the reopened database', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-cookie-import-'));
  const cleanups = [];
  t.after(async () => {
    for (const close of cleanups.reverse()) await close();
    fs.rmSync(dir, { recursive: true, force: true });
    invalidateSession('D');
  });
  const ports = [];
  let launches = 0;
  const options = {
    dataDir: dir,
    openBrowser: () => { launches++; },
    request: (url, { egress, ...opts }) => {
      if (egress) ports.push(egress);
      return httpGet(url, opts);
    },
  };
  const hooks = { after: (close) => cleanups.push(close) };
  const env = await startPlatformEnv(hooks, options);
  const account = await importAccount(env, ` Cookie: ${cookie} `);
  assert.equal(account.status, 200);
  assert.equal(account.json.status, 'success');
  assert.equal(usableSession('D').cookies, cookie);
  assert.equal((await call(env.origin, 'GET', '/api/platform/accounts')).json[0].loginState, 'valid');
  assert.equal((await call(env.origin, 'GET', portPath(7907))).json, null);

  const port = await importPort(env, 7907, portCookie);
  assert.equal(port.json.status, 'success');
  assert.equal(usableSession('D').cookies, portCookie);
  assert.deepEqual(ports, [{ kind: 'port', port: 7907 }]);
  assert.equal((await call(env.origin, 'GET', portPath(7911))).json, null);
  assert.equal(launches, 0);
  const bindings = { accountUid: 'd1', name: 'dan', email: null, bound: true, savedLoginState: 'valid' };
  assert.deepEqual((await call(env.origin, 'GET', portPath(7907))).json, bindings);
  for (const result of [account, port]) assert.ok(!JSON.stringify(result.json).includes('d-ok-1'));
  const platformCred = env.db.prepare('SELECT cipher, iv FROM platform_credential').get();
  const portCred = env.db.prepare('SELECT cipher, iv FROM port_account').get();
  assert.ok(platformCred.iv && platformCred.cipher);
  assert.equal(portCred.iv, null);
  assert.equal(portCred.cipher, null);
  await env.close();
  assert.ok(!fs.readFileSync(path.join(dir, 'r275.db')).includes('d-ok-1'));

  invalidateSession('D');
  const reopened = await startPlatformEnv(hooks, options);
  await reopened.login.restorePlatformSessions();
  assert.equal(usableSession('D').accountUid, 'd1');
  assert.equal(usableSession('D').cookies, portCookie);
  assert.deepEqual((await call(reopened.origin, 'GET', portPath(7907))).json, bindings);
  assert.equal(launches, 0);
});

test('1098 rejects anonymous Danbooru profiles and invalid imports without replacing valid bindings', async (t) => {
  t.after(() => invalidateSession('D'));
  const env = await startPlatformEnv(t, { request: (url, { egress, ...opts }) => httpGet(url, opts) });
  await importAccount(env, cookie);
  await importPort(env, 7907, portCookie);
  const savedPort = env.repo.readPortAccount(7907);
  const requests = env.fakeD.requests.length;
  for (const value of ['', 'DSESS', 'DSESS=d-ok-1\r\nX-Extra: invalid', null]) {
    assert.deepEqual(await importAccount(env, value), { status: 400, json: { error: 'invalid_cookie' } });
  }
  for (const [platform, error] of [['P', 'invalid_cookie'], ['Y', 'cookie_import_not_supported']]) {
    assert.deepEqual(await call(env.origin, 'POST', accountPath, { platform, cookie }), {
      status: 400, json: { error },
    });
  }
  assert.equal((await importPort(env, 7911, cookie)).status, 400);
  assert.equal((await importPort(env, 8377, cookie)).json.reason, 'invalid_cookie');
  assert.equal(env.fakeD.requests.length, requests);
  assert.equal((await importPort(env, 7907, 'DSESS=expired')).status, 409);
  const rejected = await importAccount(env, 'DSESS=expired');
  assert.equal(rejected.json.status, 'failed');
  assert.equal(rejected.json.reason, 'requires_login');
  assert.equal((await importAccount(env, 'DSESS=unrecognized')).json.reason, 'identity_mismatch');
  assert.equal(usableSession('D').cookies, portCookie);
  assert.equal((await call(env.origin, 'GET', '/api/platform/accounts')).json[0].loginState, 'valid');
  assert.ok(!env.facts.some(({ detail }) => detail.type === 'login_invalidated'));
  assert.deepEqual(env.repo.readPortAccount(7907), savedPort);
});

test('1098 startup records the expired Danbooru UID and exposes its A02 reminder', async (t) => {
  t.after(() => invalidateSession('D'));
  const { dir, request } = await startApp(t, {
    async prepare(_libraryRoot, dataDir) {
      const initial = await startPlatformEnv(t, { dataDir, credentialKey: loadLocalCredentialKey(dataDir) });
      assert.equal((await importAccount(initial, cookie)).json.status, 'success');
      await initial.close();
      initial.fakeD.state.mode = 'anonymous';
    },
  });
  const accounts = (await request('GET', '/api/platform/accounts')).body;
  assert.deepEqual(accounts.map(({ accountUid, loginState }) => [accountUid, loginState]), [['d1', 'lapsed']]);
  const invalidations = fs.readFileSync(platformFactsFile(dir), 'utf8').trim().split('\n')
    .map((line) => JSON.parse(line))
    .filter(({ type }) => type === 'login_invalidated');
  assert.deepEqual(invalidations.map(({ platform, accountUid }) => ({ platform, accountUid })), [
    { platform: 'D', accountUid: 'd1' },
  ]);
  const { cards } = (await request('GET', '/api/notifications')).body;
  assert.deepEqual(cards.filter(({ code }) => code === 'A02').map(({ key }) => key), ['A02:D']);
});

test('1098 obsolete local cookies never authorize D and explicit import replaces the old row', async (t) => {
  const env = await startPlatformEnv(t, { request: (url, { egress, ...opts }) => httpGet(url, opts) });
  const legacy = encryptCredential('test-key', portCookie);
  env.db.prepare('INSERT INTO port_account (port, account_uid, username, cipher, iv) VALUES (7907, ?, ?, ?, ?)')
    .run('d1', 'dan', legacy.cipher, legacy.iv);
  assert.equal(env.login.portCredentials(7907), null);
  assert.equal((await importPort(env, 7907, portCookie)).json.status, 'success');
  const endpoint = portPath(7907);
  assert.equal((await call(env.origin, 'PATCH', endpoint, { accountUid: 'd1', note: 'primary' })).status, 200);
  await importAccount(env, cookie);
  assert.equal((await call(env.origin, 'GET', endpoint)).json.note, 'primary');
  await call(env.origin, 'DELETE', endpoint, { platform: 'D', accountUid: 'd1' });
  assert.equal((await importPort(env, 7907, 'DSESS=d-ok-2')).json.status, 'success');
  assert.deepEqual((await call(env.origin, 'GET', endpoint)).json,
    { accountUid: 'd2', name: 'second', email: null, bound: true, savedLoginState: 'valid' });
});

test('1098 logging out while port cookie verification is pending prevents a late binding', async (t) => {
  let release;
  let entered;
  const started = new Promise((resolve) => { entered = resolve; });
  const verdict = new Promise((resolve) => { release = resolve; });
  const env = await startPlatformEnv(t, {
    request: async () => { entered(); return verdict; },
  });
  const pending = importPort(env, 7907, cookie);
  try {
    await Promise.race([started, pending.then(() => assert.fail('import did not verify'))]);
    assert.equal((await importPort(env, 7907, cookie)).status, 409);
    assert.equal((await call(env.origin, 'DELETE', portPath(7907))).status, 200);
  } finally {
    release({ status: 200, body: JSON.stringify({ id: 'd1', name: 'dan' }) });
  }
  assert.equal((await pending).json.reason, 'logged_out');
  assert.equal((await call(env.origin, 'GET', portPath(7907))).json, null);
});
