import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAccountLogin } from '../../../src/server/platform/accounts/login.js';
import { createAccountRepository } from '../../../src/server/platform/accounts/repository.js';
import { createFactJournal } from '../../../src/server/platform/fact-journal.js';
import { createPlatformRoutes } from '../../../src/server/platform/routes.js';
import { activateSession, invalidateSession, sessionAccountUid } from '../../../src/server/platform/sessions.js';
import {
  createLapseOf, createLoginLapses, loginBoundFact, platformFactsFile,
} from '../../../src/server/wiring/login-facts.js';
import { startApp } from '../settings/_app-process.mjs';
import { call, pixivHomepage, startPlatformEnv } from './_fixture.js';

async function pixivAccounts(t) {
  invalidateSession('P');
  t.after(() => invalidateSession('P'));
  const checked = [];
  const env = await startPlatformEnv(t, { request: async (_url, { headers }) => {
    const id = /PHPSESSID=(\d+)_/.exec(headers.cookie)[1];
    checked.push(id);
    return { status: 200, body: pixivHomepage({ id, name: id }) };
  } });
  for (const id of ['777', '888']) {
    assert.equal((await env.login.importCookie('P', `PHPSESSID=${id}_fixture`)).status, 'success');
  }
  const states = async () => (await call(env.origin, 'GET', '/api/platform/accounts')).json
    .map(({ accountUid, loginState }) => [accountUid, loginState]);
  return { login: env.login, checked, states };
}

test('504 importing another Pixiv account retains the first verified login', async (t) => {
  const { states, checked } = await pixivAccounts(t);
  assert.deepEqual(await states(), [['777', 'valid'], ['888', 'valid']]);
  assert.deepEqual(checked, ['777', '888']);
});

test('504 startup verifies every saved Pixiv account without replacing the preferred session', async (t) => {
  const { login, states, checked } = await pixivAccounts(t);
  login.markSessionInvalid('P');
  checked.length = 0;
  await login.restorePlatformSessions();
  assert.deepEqual(checked, ['888', '777']);
  assert.equal(sessionAccountUid('P'), '888');
  assert.deepEqual(await states(), [['777', 'valid'], ['888', 'valid']]);
  login.markSessionInvalid('P', '777');
  assert.deepEqual(await states(), [['777', 'unknown'], ['888', 'valid']]);
});

test('504 each account reports valid, lapsed or unknown from the same facts as A02', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b10-state-'));
  const db = openDatabase(':memory:');
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });
  migrate(db);
  const file = platformFactsFile(dir);
  const journal = createFactJournal({ file });
  const repo = createAccountRepository(db);
  const login = createAccountLogin({ db, repo, publish: (fact) => journal.append(fact) });
  const route = createPlatformRoutes({ db, repo, login, lapseOf: createLapseOf(file) })
    .find((entry) => entry.method === 'GET' && entry.path === '/api/platform/accounts');
  const states = async () => (await route.handler()).map((row) => [row.accountUid, row.loginState]);
  const a02 = () => createLoginLapses({ file, activeAccounts: () => repo.listAccounts() })()
    .map((lapse) => lapse.platform);
  const add = (platform, accountUid) => repo.upsertAccount({ platform, accountUid, platformUsername: accountUid, now: 1 });
  const activate = (platform, accountUid) => activateSession({
    platform, accountUid, username: accountUid, cookies: 'c', activatedAt: 1,
  });
  invalidateSession('P');
  invalidateSession('D');

  add('P', 'p1');
  add('D', 'd9');
  assert.deepEqual(await states(), [['p1', 'unknown'], ['d9', 'unknown']]);
  activate('P', 'p1');
  assert.deepEqual(await states(), [['p1', 'valid'], ['d9', 'unknown']]);
  login.markSessionInvalid('P');
  assert.deepEqual(await states(), [['p1', 'lapsed'], ['d9', 'unknown']]);
  assert.deepEqual(a02(), ['P']);
  activate('P', 'p1');
  journal.append(loginBoundFact('P'));
  assert.deepEqual(await states(), [['p1', 'valid'], ['d9', 'unknown']]);
  assert.deepEqual(a02(), []);

  // 同平台两账号：未带账号的失效事实不归到任何一个；带账号的只归该账号。
  add('P', 'p2');
  login.markSessionInvalid('P');
  assert.deepEqual(await states(), [['p1', 'unknown'], ['d9', 'unknown'], ['p2', 'unknown']]);
  journal.append({ type: 'login_invalidated', platform: 'P', accountUid: 'p2' });
  assert.deepEqual(await states(), [['p1', 'unknown'], ['d9', 'unknown'], ['p2', 'lapsed']]);

  activate('P', 'p1');
  login.markSessionInvalid('P', 'p2');
  assert.deepEqual(await states(), [['p1', 'valid'], ['d9', 'unknown'], ['p2', 'lapsed']]);
});

test('504 two Pixiv accounts keep separate lapses through disable and re-login', async (t) => {
  const { dir, db, request } = await startApp(t);
  const repo = createAccountRepository(db);
  const journal = createFactJournal({ file: platformFactsFile(dir) });
  for (const uid of ['p1', 'p2', 'p3']) {
    repo.upsertAccount({ platform: 'P', accountUid: uid, platformUsername: uid, now: 1 });
  }
  const lapse = (accountUid) => journal.append({ type: 'login_invalidated', platform: 'P', accountUid });
  const states = async () => (await request('GET', '/api/platform/accounts')).body
    .map((row) => [row.accountUid, row.loginState]);
  const a02 = async () => (await request('GET', '/api/notifications')).body.cards
    .filter((card) => card.code === 'A02').map((card) => card.key);

  lapse('p1');
  lapse('p2');
  lapse('p3');
  assert.deepEqual(await states(), [['p1', 'lapsed'], ['p2', 'lapsed'], ['p3', 'lapsed']]);
  assert.deepEqual(await a02(), ['A02:P']);

  assert.equal((await request('POST', '/api/platform/accounts/P/p2/disable', { confirm: true })).status, 200);
  assert.deepEqual(await states(), [['p1', 'lapsed'], ['p3', 'lapsed']]);
  assert.deepEqual(await a02(), ['A02:P']);

  // p3 重新登录：只解除自己；不带账号的恢复事实也不替 p1 恢复。
  journal.append(loginBoundFact('P', 'p3'));
  journal.append({ type: 'login_restored', platform: 'P' });
  assert.deepEqual(await states(), [['p1', 'lapsed'], ['p3', 'unknown']]);
  assert.deepEqual(await a02(), ['A02:P']);

  journal.append(loginBoundFact('P', 'p1'));
  assert.deepEqual(await states(), [['p1', 'unknown'], ['p3', 'unknown']]);
  assert.deepEqual(await a02(), []);
});

test('504 a failed online verification names the account it checked', async (t) => {
  invalidateSession('P');
  const env = await startPlatformEnv(t);
  assert.equal((await env.login.importCookie('P', 'PHPSESSID=777_sid-ok-1')).status, 'success');
  env.fakeP.state.mode = 'nologin';
  await env.login.verifyStored('P');
  assert.equal(env.facts.at(-1).detail.accountUid, '777');
});

test('504 the running app feeds the account list from the fact journal behind A02', async (t) => {
  const { dir, db, request } = await startApp(t);
  const repo = createAccountRepository(db);
  repo.upsertAccount({ platform: 'P', accountUid: 'p1', platformUsername: 'p', now: 1 });
  repo.upsertAccount({ platform: 'D', accountUid: 'd1', platformUsername: 'd', now: 1 });
  createFactJournal({ file: platformFactsFile(dir) }).append({ type: 'login_invalidated', platform: 'P' });

  const accounts = (await request('GET', '/api/platform/accounts')).body;
  assert.deepEqual(accounts.map((row) => [row.platform, row.loginState]), [['P', 'lapsed'], ['D', 'unknown']]);
  const cards = (await request('GET', '/api/notifications')).body.cards.filter((card) => card.code === 'A02');
  assert.deepEqual(cards.map((card) => card.key), ['A02:P']);
});

test('504 bound card shares saved account state through invalidation', async (t) => {
  const env = await startPlatformEnv(t);
  const path = '/api/platform/ports/7911/account';
  await call(env.origin, 'POST', '/api/platform/login', { platform: 'P', cookie: 'PHPSESSID=777_sid-ok-1' });
  assert.equal((await call(env.origin, 'PUT', path, { platform: 'P', accountUid: '777' })).status, 200);
  for (const state of ['valid', 'unknown']) {
    const account = (await call(env.origin, 'GET', '/api/platform/accounts')).json[0];
    assert.equal(account.loginState, state);
    assert.equal((await call(env.origin, 'GET', path)).json.savedLoginState, account.loginState);
    env.login.markSessionInvalid('P', '777');
  }
});
