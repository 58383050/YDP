import assert from 'node:assert/strict';
import net from 'node:net';
import test from 'node:test';
import { createAuthorization } from '../../../src/server/platform/authorization.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createPixivClient } from '../../../src/server/platform/adapters/pixiv.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createPortQualifier } from '../../../src/server/platform/port-qualification.js';
import { createStartupRefresh } from '../../../src/server/platform/refresh.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { call, pixivHomepage, startPlatformEnv } from './_fixture.js';

const loginPath = '/api/platform/login';

test('1098 catalog and detail send the exact credential verified for the granted port', async (t) => {
  const port = 7911;
  const cookie = 'PHPSESSID=777_port-session';
  const observed = [];
  const env = await startPlatformEnv(t, { request: async () => ({
    status: 200, body: pixivHomepage({ id: '777', name: 'fixture' }),
  }) });
  const connect = net.connect;
  t.mock.method(net, 'connect', (options, ...args) => connect(options?.port === port && options.host === '127.0.0.1'
    ? { ...options, port: env.fakeP.port } : options, ...args));
  const end = '/api/platform/ports/7911/account';
  assert.equal((await call(env.origin, 'POST', loginPath, { platform: 'P', cookie: 'PHPSESSID=777_settings-session' })).json.status, 'success');
  assert.equal((await call(env.origin, 'POST', end, { cookie })).json.status, 'success');
  const pool = createPortPool();
  pool.setExitMapping(port, '8.8.8.8');
  const ports = createPortQualifier({
    pool, observeExit: async () => {}, nodeRefs: () => new Map([[port, 'fixture-node']]),
    verifySession: async (input) => {
      observed.push(['qualification', input.egress.port, input.cookies]);
      return { ok: input.cookies === cookie };
    },
  });
  const auth = createAuthorization({ db: env.db, login: env.login, ports });
  await auth.qualifyPixivPorts(port);
  const capture = (kind, { cookies, egress }) => observed.push([kind, egress.port, cookies]);
  const client = {
    origin: env.fakeP.origin,
    fetchProfileAll: async (_uid, options) => { capture('catalog', options); return { ok: true, illustIds: [123] }; },
    fetchIllustPages: async (_id, options) => { capture('pages', options); return { ok: true, pages: [] }; },
    fetchIllust: async (_id, options) => { capture('detail', options); return { ok: true, illust: { pageCount: 0 } }; },
  };
  const fetcher = createRecordFetcher({ login: env.login, pool, clients: () => client });
  await fetcher.fetchAccountRecords('P', '123', auth.pixivAuthorization().accountUid);
  assert.deepEqual(observed, ['qualification', 'catalog', 'pages', 'detail'].map(kind => [kind, port, cookie]));
});

test('1098 newly imported P and D port accounts expose their verified email without storing it in cleartext', async (t) => {
  const email = 'port-fixture@example.test';
  const identity = { id: '777', name: 'fixture', email };
  const env = await startPlatformEnv(t, { request: async (url) => ({ status: 200,
    body: new URL(url).pathname === '/' ? pixivHomepage(identity) : JSON.stringify(identity),
  }) });
  for (const [port, cookie] of [[7911, 'PHPSESSID=777_fixture'], [7907, 'DSESS=fixture']]) {
    const path = `/api/platform/ports/${port}/account`;
    const { json: flow } = await call(env.origin, 'POST', path);
    assert.equal((await call(env.origin, 'POST', path, { cookie, flowId: flow.flowId })).json.status, 'success');
    assert.deepEqual((await call(env.origin, 'GET', path)).json, { accountUid: '777', name: 'fixture', email, bound: true, savedLoginState: 'valid' });
    const stored = env.db.prepare('SELECT email, cipher FROM port_account WHERE port = ?').get(port);
    assert.ok(stored.email && !stored.email.includes(email));
    assert.equal(stored.cipher, null);
  }
});

test('1098 startup refresh revokes a rejected shared grant and invalidates the same UID', async (t) => {
  const port = 7911;
  const settingsCookie = 'PHPSESSID=777_sid-ok-1';
  const portCookie = 'PHPSESSID=777_port-session';
  const env = await startPlatformEnv(t, { request: async () => ({
    status: 200, body: pixivHomepage({ id: '777', name: 'fixture' }),
  }) });
  const connect = net.connect;
  t.mock.method(net, 'connect', (options, ...args) => connect(options?.port === port && options.host === '127.0.0.1'
    ? { ...options, port: env.fakeP.port } : options, ...args));
  const accountState = async () => (await call(env.origin, 'GET', '/api/platform/accounts')).json[0].loginState;
  assert.equal((await call(env.origin, 'POST', loginPath, { platform: 'P', cookie: settingsCookie })).json.status, 'success');
  assert.equal((await call(env.origin, 'POST', '/api/platform/ports/7911/account', { cookie: portCookie })).json.status, 'success');
  assert.equal(await accountState(), 'valid');

  const identity = createIdentityRepository(env.db);
  const artistId = identity.createArtist({ status: 'confirmed' });
  identity.addAccount({ artistId, platform: 'P', accountUid: '123', displayName: 'fixture artist' });
  const pool = createPortPool();
  pool.setExitMapping(port, '8.8.8.8');
  const ports = createPortQualifier({
    pool, nodeRefs: () => new Map([[port, 'fixture-node']]),
    verifySession: async ({ cookies }) => ({ ok: cookies === portCookie }),
  });
  const auth = createAuthorization({ db: env.db, login: env.login, ports });
  await auth.qualifyPixivPorts();
  const client = createPixivClient({ origin: env.fakeP.origin });
  const refresh = createStartupRefresh({
    db: env.db, login: env.login, authorization: auth.pixivAuthorization, pool,
    clients: () => ({
      fetchProfileAll(uid, { cookies, egress }) {
        assert.equal(egress.port, port);
        return client.fetchProfileAll(uid, { cookies });
      },
    }),
    governor: { readResponse: () => null },
    publish: () => {}, journal: { append: () => {} },
  });
  const summary = await refresh.startRound().done;
  assert.deepEqual(summary.pending, [{ accountUid: '123', reason: 'requires_login' }]);
  assert.equal(env.fakeP.requests[0].cookie, portCookie);
  assert.equal((await client.fetchProfileAll('123', { cookies: settingsCookie })).ok, true);
  assert.equal(await accountState(), 'unknown');
  assert.equal(env.facts.some(({ detail }) => detail.type === 'login_invalidated'), true);
  assert.deepEqual(pool.existencePorts({ accountUid: '777' }), []);
});

test('1098 a saved Pixiv port starts artist refresh only after qualification has node evidence', async (t) => {
  const port = 7911;
  const cookies = 'PHPSESSID=777_sid-ok-1';
  const env = await startPlatformEnv(t, { request: async () => ({
    status: 200, body: pixivHomepage({ id: '777', name: 'fixture' }),
  }) });
  const connect = net.connect;
  t.mock.method(net, 'connect', (options, ...args) => connect(options?.port === port && options.host === '127.0.0.1'
    ? { ...options, port: env.fakeP.port } : options, ...args));
  assert.equal((await call(env.origin, 'POST', loginPath, { platform: 'P', cookie: cookies })).json.status, 'success');
  assert.equal((await call(env.origin, 'POST', '/api/platform/ports/7911/account', { cookie: cookies })).json.status, 'success');

  const identity = createIdentityRepository(env.db);
  const artistId = identity.createArtist({ status: 'confirmed' });
  identity.addAccount({ artistId, platform: 'P', accountUid: '123', displayName: 'fixture artist' });
  const pool = createPortPool();
  pool.setExitMapping(port, '8.8.8.8');
  const nodeRefs = new Map();
  const observations = [];
  const ports = createPortQualifier({
    pool, observeExit: async changed => observations.push(changed), nodeRefs: () => nodeRefs, verifySession: async () => ({ ok: true }),
  });
  const auth = createAuthorization({ db: env.db, login: env.login, ports });
  const client = createPixivClient({ origin: env.fakeP.origin });
  const facts = [];
  const saved = new Map();
  const refresh = createStartupRefresh({
    db: env.db, login: env.login, authorization: auth.pixivAuthorization, pool,
    clients: () => ({
      fetchProfileAll(uid, { cookies: grant, egress }) {
        assert.deepEqual(egress, { kind: 'port', port });
        return client.fetchProfileAll(uid, { cookies: grant });
      },
    }),
    governor: {
      readResponse: (_, key) => saved.get(key),
      writeResponse: (_, key, value) => saved.set(key, { value }),
    },
    publish: (fact) => facts.push(fact), journal: { append: (fact) => facts.push(fact) },
  });

  await auth.qualifyPixivPorts(undefined, port);
  assert.deepEqual(observations, [port]);
  const blocked = await refresh.startRound().done;
  assert.deepEqual(blocked.pending, [{ accountUid: '123', reason: 'no_eligible_port' }]);
  assert.equal(env.fakeP.requests.length, 0);

  nodeRefs.set(port, 'fixture-node');
  await auth.qualifyPixivPorts(port);
  const ready = await refresh.startRound().done;
  assert.equal(ready.completed.length, 1);
  assert.equal(ready.pending.length, 0);
  assert.ok(env.fakeP.requests.some(({ path }) => path === '/ajax/user/123/profile/all'));
  assert.equal(saved.size, 1);
  assert.deepEqual(facts.filter(({ type }) => type === 'refresh_round_completed')
    .map(({ completed, pending }) => [completed, pending]), [[0, 1], [1, 0]]);
});
