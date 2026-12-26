import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { migrate, openDatabase } from '../../../src/server/db.js';
import { writeBinding } from '../../../src/server/identity/binding.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { encryptCredential } from '../../../src/server/platform/accounts/credential-cipher.js';
import { createAccountLogin } from '../../../src/server/platform/accounts/login.js';
import { createAccountRepository } from '../../../src/server/platform/accounts/repository.js';
import { listenFree } from '../_listen.js';
import { fixtureInterval } from '../_fixture-interval.mjs';
import { fakePixiv } from '../platform/_fixture.js';
import { startApp } from '../settings/_app-process.mjs';
import { A, makeFolder } from '../library/_fixture.js';

async function waitFor(read, timeoutMs = 5000) {
  const deadline = performance.now() + timeoutMs;
  for (;;) {
    const result = read();
    if (result) return result;
    if (performance.now() >= deadline) break;
    await delay(25);
  }
  assert.fail('Timed out waiting for persisted crawl evidence');
}

test('594/617/625 source binding and production rescan persist a multi-page Danbooru catalog', async (t) => {
  const requests = [];
  const posts = Array.from({ length: 21 }, (_, i) => ({
    id: 141 - i, tag_string: 'fixture_artist', image_width: 20, image_height: 10,
  }));
  const fixture = createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    res.setHeader('Content-Type', 'application/json');
    // Startup can page the public artist directory before or during a rescan.
    // Keep name lookups, individual artists and all post requests observable.
    if (req.method === 'GET' && url.pathname === '/artists.json'
      && url.searchParams.get('search[is_deleted]') === 'false'
      && url.searchParams.has('page')
      && [...url.searchParams.keys()].every(key => ['only', 'search[is_deleted]', 'limit', 'page'].includes(key))) {
      t.diagnostic('background artist directory page=' + url.searchParams.get('page'));
      return res.end('[]');
    }
    requests.push(url);
    if (url.pathname === '/artists/41.json') {
      res.end(JSON.stringify({ id: 41, name: 'fixture_artist' }));
    } else if (url.pathname === '/posts.json' && url.searchParams.get('tags') === 'fixture_artist') {
      const page = url.searchParams.get('page');
      const remaining = page ? posts.filter(({ id }) => id < Number(page.slice(1))) : posts;
      res.end(JSON.stringify(remaining.slice(0, Number(url.searchParams.get('limit')))));
    } else {
      res.end('[]');
    }
  });
  const origin = `http://127.0.0.1:${await listenFree(fixture)}`;
  t.after(() => fixture.close());

  const env = { R275_CREDENTIAL_KEY: 'fixture-key' };
  const { db, dir, request } = await startApp(t, { env, prepare(_libraryRoot, dataDir) {
    const preload = path.join(dataDir, 'transport.mjs');
    writeFileSync(preload, fixtureTransport(origin, { 7907: '192.0.2.7' }));
    env.NODE_OPTIONS = `--import=${pathToFileURL(preload).href}`;
  } });
  await waitFor(() => db.prepare('SELECT id FROM crawl_round').get());
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM crawl_task').get().n, 0);
  db.prepare("UPDATE source_adapter SET target_domain = ? WHERE source = 'D'").run(origin);
  const accounts = createAccountRepository(db);
  const id = accounts.upsertAccount({ platform: 'D', accountUid: '77', platformUsername: 'fixture', now: 1 });
  accounts.saveCredential(id, { ...encryptCredential('fixture-key', 'session=fixture'), now: 1 });
  assert.equal((await request('PUT', '/api/platform/ports/7907/account', { platform: 'D', accountUid: '77' })).status, 200);
  const artistId = createIdentityRepository(db).createArtist({ status: 'pending_identity' });
  const rejected = await request('POST', '/api/crawl/rescan', { artistId });
  assert.equal(rejected.status, 400);
  assert.equal(rejected.body.error, 'artist_not_managed');
  assert.equal(db.prepare('SELECT 1 FROM rescan_queue WHERE artist_id = ?').get(artistId), undefined);
  assert.equal(db.prepare('SELECT 1 FROM crawl_task WHERE artist_id = ?').get(artistId), undefined);
  assert.deepEqual(requests.map(url => url.pathname + url.search), []);

  const bound = await request('POST', '/api/accounts', {
    artistId, platform: 'D', accountUid: '41', displayName: 'Local display name',
  });
  assert.equal(bound.status, 200);
  const facts = path.join(dir, 'platform-facts.jsonl');
  const backfill = await waitFor(() => readFileSync(facts, 'utf8').trim().split('\n').map(JSON.parse)
    .find(({ type }) => type === 'backfill_completed' || type === 'backfill_failed'));
  assert.equal(backfill.type, 'backfill_completed');
  assert.equal(backfill.total, 21);

  const completed = () => db.prepare(`
    SELECT t.round_id, t.scope, x.rescan_id FROM crawl_task t
    LEFT JOIN rescan_execution_round x ON x.round_id = t.round_id
    WHERE t.artist_id = ? AND t.status = 'done' ORDER BY t.id
  `).all(artistId);
  await waitFor(() => completed().length === 1);
  const [first] = completed();
  assert.equal(first.scope, 'full_history');
  assert.equal(first.rescan_id, null);
  assert.equal(db.prepare("SELECT first_full_done FROM account WHERE artist_id=? AND platform='D' AND account_uid='41'")
    .get(artistId).first_full_done, 1);
  const queued = await request('POST', '/api/crawl/rescan', { artistId });
  assert.equal(queued.status, 200);
  assert.equal(queued.body.queued, true);
  await waitFor(() => completed().length === 2);
  const [, rescan] = completed();
  assert.ok(rescan.rescan_id > 0);
  assert.equal(rescan.scope, 'full_history');
  assert.notEqual(rescan.round_id, first.round_id);
  for (const task of [first, rescan]) {
    const work = db.prepare(`
      SELECT ws.source_pid FROM crawl_work cw
      JOIN work_source ws ON ws.work_id = cw.work_id AND ws.source = cw.source
      WHERE cw.artist_id = ? AND cw.source = 'D' AND cw.round_id = ?
    `).all(artistId, task.round_id);
    assert.deepEqual(work.map(row => Number(row.source_pid)).sort((a, b) => b - a), posts.map(p => p.id));
  }
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM crawl_task').get().n, 2);
  const catalog = requests.filter(url => url.pathname === '/artists/41.json' || url.searchParams.get('tags') === 'fixture_artist')
    .map(url => [url.pathname, url.searchParams.get('page')]);
  const pages = [['/artists/41.json', null], ['/posts.json', null], ['/posts.json', 'b122']];
  // 绑定补捞与首次全量可交错，显式重扫在两者完成后独立翻页。
  assert.deepEqual(catalog.slice(0, -3).sort(), [...pages, ...pages].sort());
  assert.deepEqual(catalog.slice(-3), pages);
  t.diagnostic('D exit=7907, first full + rescan done, backfill total=21, each round includes PID=121');

  const lostArtistId = createIdentityRepository(db).createArtist({ status: 'pending_identity' });
  assert.equal((await request('POST', '/api/accounts', {
    artistId: lostArtistId, platform: 'D', accountUid: '42', displayName: 'fixture_artist',
  })).status, 200);
  const failed = await waitFor(() => readFileSync(facts, 'utf8').trim().split('\n').map(JSON.parse)
    .find(({ type, accountUid }) => type === 'backfill_failed' && accountUid === '42'));
  assert.equal(failed.reason, 'posts_failed:read_failed');
  assert.equal(requests.at(-1).pathname, '/artists/42.json');
});

function fixtureTransport(origin, exits) {
  const moduleUrl = new URL('../../../src/server/platform/http-get.js', import.meta.url).href;
  const transport = `
    export * from ${JSON.stringify(moduleUrl + '?fixture-real')};
    import { httpGet as actual } from ${JSON.stringify(moduleUrl + '?fixture-real')};
    const exits = ${JSON.stringify(exits)};
    export { httpGet as galleryGet };
    export function httpGet(url, options = {}) {
      const port = options.egress?.port;
      if (String(url) === 'https://api.ipify.org') {
        return exits[port]
          ? { ok: true, status: 200, body: exits[port] }
          : { ok: false, status: 0, errorKind: 'connection' };
      }
      const target = new URL(url);
      if (port === 8377 && target.hostname === 'yande.re' && target.pathname === '/post.json'
        && target.searchParams.get('tags')?.startsWith('source:')) {
        // A temporarily unavailable supplement must not block local Pixiv evidence.
        return { ok: false, status: 503, headers: {} };
      }
      if (String(url).startsWith(${JSON.stringify(origin + '/')}) && exits[port]) {
        return actual(url, { ...options, egress: { ...options.egress, kind: 'direct' } });
      }
      throw new Error('Unexpected fixture network destination or port');
    }
  `;
  return `
    ${fixtureInterval('D')}
    import net from 'node:net';
    import { registerHooks } from 'node:module';
    const connect = net.connect;
    net.connect = (options, ...args) => connect(
      options?.host === '127.0.0.1' && options.port >= 7911 && options.port <= 7918
        ? { ...options, port: ${new URL(origin).port} } : options, ...args);
    registerHooks({ load(url, context, next) {
      return url === ${JSON.stringify(moduleUrl)}
        ? { format: 'module', shortCircuit: true, source: ${JSON.stringify(transport)} }
        : next(url, context);
    } });
  `;
}

async function startPixiv(t, { exits, choices, boundPorts, providerProxies = [], previousKeyPort, libraryFiles }) {
  const fake = await fakePixiv(t);
  const controller = createServer((req, res) => {
    if (req.url === '/proxies') {
      const proxies = Object.fromEntries(Object.entries(choices).map(([name, now]) =>
        [name, { name, type: 'Selector', now, all: [now] }]));
      return res.end(JSON.stringify({ proxies }));
    }
    if (req.url === '/providers/proxies') {
      return res.end(JSON.stringify({ providers: { fixture: { proxies: providerProxies } } }));
    }
    const name = decodeURIComponent(req.url.slice('/proxies/'.length));
    if (name === 'same-leaf') return res.end(JSON.stringify({ name, type: 'Shadowsocks' }));
    const now = choices[name];
    if (!now) return res.writeHead(404).end();
    res.end(JSON.stringify({ name, type: 'Selector', now, all: [now] }));
  });
  const controllerPort = await listenFree(controller);
  t.after(() => controller.close());

  const env = { R275_CREDENTIAL_KEY: 'fixture-key' };
  const { dir, db, request } = await startApp(t, { env, prepare(libraryRoot, dataDir) {
    if (libraryFiles) makeFolder(libraryRoot, 'Unidentified', libraryFiles);
    const preload = path.join(dataDir, 'transport.mjs');
    writeFileSync(preload, fixtureTransport(fake.origin, exits));
    const runtimeFile = path.join(dataDir, 'clash-verge.yaml');
    writeFileSync(runtimeFile, `external-controller: 127.0.0.1:${controllerPort}\n`);
    env.NODE_OPTIONS = `--import=${pathToFileURL(preload).href}`;
    env.R275_CLASH_RUNTIME_FILE = runtimeFile;
    const seed = openDatabase(path.join(dataDir, 'r275.db'));
    try {
      migrate(seed);
      seed.prepare("UPDATE source_adapter SET target_domain = ? WHERE source = 'P'").run(fake.origin);
      const accounts = createAccountRepository(seed);
      const now = Date.now();
      const id = accounts.upsertAccount({ platform: 'P', accountUid: '777', platformUsername: 'fixture', now });
      accounts.saveCredential(id, { ...encryptCredential(env.R275_CREDENTIAL_KEY, 'PHPSESSID=777_sid-ok-1'), now });
      for (const port of boundPorts) accounts.bindPortAccount(port, { id });
      if (previousKeyPort !== undefined) {
        const other = accounts.upsertAccount({ platform: 'P', accountUid: '888', platformUsername: 'other', now });
        accounts.saveCredential(other, { ...encryptCredential('previous-fixture-key', 'PHPSESSID=888_old'), now });
        accounts.bindPortAccount(previousKeyPort, { id: other });
        const login = createAccountLogin({ db: seed, repo: accounts, credentialKey: env.R275_CREDENTIAL_KEY });
        assert.equal(login.readPortAccount(previousKeyPort).bound, true);
        assert.deepEqual(login.portCredentials(previousKeyPort), { accountUid: '888', cookies: null });
      }
      const identity = createIdentityRepository(seed);
      const artistId = identity.createArtist({ status: 'pending_identity' });
      writeBinding(identity, { artistId, accountUid: '123', platform: 'P', displayName: 'fixture' });
    } finally {
      seed.close();
    }
  } });
  const facts = path.join(dir, 'platform-facts.jsonl');
  // On one qualified exit, startup and catalog jobs share rate-limited requests.
  // Wait for the completed round itself, allowing the server readiness budget.
  const round = await waitFor(() => existsSync(facts) && readFileSync(facts, 'utf8').trim().split('\n').filter(Boolean)
    .map(JSON.parse).find(({ type }) => type === 'refresh_round_completed'), 15000);
  const ports = await request('GET', '/api/dashboard/ports');
  assert.equal(ports.status, 200);
  const [first, second] = ports.body.pixiv.filter(({ port }) => port === 7911 || port === 7912);
  const catalogRequests = fake.requests.filter(({ path }) => path === '/ajax/user/123/profile/all');
  t.diagnostic(JSON.stringify({ completed: round.completed, pending: round.pending,
    catalogRequests: catalogRequests.length, statuses: [first.status, second.status] }));
  return { round, first, second, catalogRequests, db, facts };
}

test('1098 production startup discovers the Pixiv author of a new library folder', async (t) => {
  const { db, facts } = await startPixiv(t, {
    exits: { 7911: '8.8.8.8' },
    choices: { 'PX-7911': 'GROUP-A', 'GROUP-A': 'provider-leaf' },
    boundPorts: [7911],
    providerProxies: [{ name: 'provider-leaf', type: 'Shadowsocks' }],
    libraryFiles: { '61 p0 Unidentified.jpg': A },
  });
  const bound = await waitFor(() => db.prepare(`
    SELECT a.artist_id, a.binding_origin, ar.status
    FROM account a JOIN artist ar ON ar.id = a.artist_id
    WHERE a.platform = 'P' AND a.account_uid = '777'`).get());
  assert.equal(bound.binding_origin, 'auto');
  assert.equal(bound.status, 'confirmed');
  const backfill = await waitFor(() => readFileSync(facts, 'utf8').trim().split('\n').map(JSON.parse)
    .find(({ type, accountUid }) => type.startsWith('backfill_') && accountUid === '777'));
  assert.equal(backfill.type, 'backfill_completed');
  const task = await waitFor(() => db.prepare(`
    SELECT scope FROM crawl_task WHERE artist_id = ? AND status = 'done'`).get(bound.artist_id));
  assert.equal(task.scope, 'full_history');
});

test('239 distinct exits sharing a leaf qualify at startup and appear on S04', async (t) => {
  const { round, first, second, catalogRequests } = await startPixiv(t, {
    exits: { 7911: '8.8.8.8', 7912: '1.1.1.1' },
    choices: { 'PX-7911': 'GROUP-A', 'PX-7912': 'GROUP-B', 'GROUP-A': 'same-leaf', 'GROUP-B': 'same-leaf' },
    boundPorts: [7911, 7912],
  });
  assert.deepEqual([first.status, second.status], ['running', 'running']);
  assert.deepEqual([round.completed, round.pending], [1, 0]);
  assert.ok(catalogRequests.length > 0);
  assert.deepEqual([first.exit?.ip, second.exit?.ip], ['8.8.8.8', '1.1.1.1']);
  assert.match(first.nodeRef, /^node-[0-9a-f]{16}$/);
  assert.equal(first.nodeRef, second.nodeRef);
});

test('239 provider-only Pixiv leaf is recorded and qualifies startup', async (t) => {
  const { round, first, catalogRequests } = await startPixiv(t, {
    exits: { 7911: '8.8.8.8' },
    choices: { 'PX-7911': 'GROUP-A', 'GROUP-A': 'provider-leaf' },
    boundPorts: [7911],
    providerProxies: [{ name: 'provider-leaf', type: 'Shadowsocks' }],
  });
  assert.deepEqual([round.completed, round.pending], [1, 0]);
  assert.ok(catalogRequests.length > 0);
  assert.equal(first.exit?.ip, '8.8.8.8');
  assert.match(first.nodeRef, /^node-[0-9a-f]{16}$/);
  assert.equal(first.status, 'running');
});

for (const [label, exitIp] of [['no verified exit', null], ['a verified exit', '1.1.1.1']]) {
  test(`239 unbound Pixiv port with ${label} does not block startup on a shared leaf`, async (t) => {
    const { round, first, second, catalogRequests } = await startPixiv(t, {
      exits: { 7911: '8.8.8.8', 7912: exitIp },
      choices: { 'PX-7911': 'same-leaf', 'PX-7912': 'same-leaf' },
      boundPorts: [7911],
    });
    assert.deepEqual([first.exit?.ip ?? null, second.exit?.ip ?? null], ['8.8.8.8', exitIp]);
    assert.match(first.nodeRef, /^node-[0-9a-f]{16}$/);
    assert.equal(first.nodeRef, second.nodeRef);
    assert.deepEqual([round.completed, round.pending], [1, 0]);
    assert.ok(catalogRequests.length > 0);
    assert.equal(first.status, 'running');
    assert.equal(second.status, 'pending');
    assert.equal(second.nodeStale, false);
  });
}

test('239 Pixiv port with previous-key credentials does not block startup on a shared leaf', async (t) => {
  const { round, first, second, catalogRequests } = await startPixiv(t, {
    exits: { 7911: '8.8.8.8', 7912: '1.1.1.1' },
    choices: { 'PX-7911': 'same-leaf', 'PX-7912': 'same-leaf' },
    boundPorts: [7911],
    previousKeyPort: 7912,
  });
  assert.deepEqual([first.exit?.ip, second.exit?.ip], ['8.8.8.8', '1.1.1.1']);
  assert.match(first.nodeRef, /^node-[0-9a-f]{16}$/);
  assert.equal(first.nodeRef, second.nodeRef);
  assert.deepEqual([round.completed, round.pending], [1, 0]);
  assert.ok(catalogRequests.length > 0);
  assert.deepEqual([first.status, second.status], ['running', 'pending']);
});
