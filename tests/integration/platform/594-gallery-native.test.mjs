import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { extractGallery, galleryResponse } from '../../../src/server/platform/gallery-process.js';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createGalleryAccounts } from '../../../src/server/platform/accounts/gallery-accounts.js';
import { bindingSources } from '../../../src/server/platform/artist-sites.js';
import { createPlatformAccess, createPlatformClientFactory } from '../../../src/server/wiring/platform-clients.js';
import { profileRequester } from '../../../src/server/wiring/startup-identity.js';
import { createProfileCache } from '../../../src/server/identity/profile-cache.js';

test('594 real extractor and authenticated transport surface 429 once and respect cooldown',
  { timeout: 15000 }, async t => {
    const requests = [];
    const server = createServer((req, res) => {
      requests.push([new URL(req.url, 'http://localhost').pathname, req.headers.cookie]);
      res.writeHead(429, { 'Retry-After': '92' }).end('{}');
    });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => { server.closeAllConnections(); server.close(); });
    const origin = 'http://127.0.0.1:' + server.address().port;
    const query = { platform: 'Y', url: 'moebooru:' + origin + '/post?tags=cat' };
    const extract = () => Array.fromAsync(extractGallery(query, { signal: t.signal }));
    await assert.rejects(extract(), { outcome: 'http_429', retryAfter: '92' });
    await assert.rejects(extract(), error => error.outcome === 'http_429' && Number(error.retryAfter) > 0);
    const response = await galleryResponse('P', origin + '/ajax/illust/5/pages', {
      headers: { cookie: 'PHPSESSID=fixture' }, timeoutMs: 5000,
    });
    assert.equal(response.status, 429);
    assert.equal(response.headers.get('retry-after'), '92');
    assert.deepEqual(requests, [['/post.json', undefined], ['/ajax/illust/5/pages', 'PHPSESSID=fixture']]);
  });

function setup(context) {
  const db = openDatabase(':memory:');
  context.after(() => db.close());
  migrate(db);
  createPlatformAccess(db, { credentialKey: 'fixture' });
  const pool = createGalleryAccounts(db, 'fixture', async () => 'valid');
  return { db, pool };
}

test('9 an existing installation retires the original adapter without erasing historical bindings', context => {
  const db = openDatabase(':memory:');
  context.after(() => db.close());
  migrate(db);
  db.exec(`INSERT INTO source_adapter VALUES ('K','active','https://konachan.com');
    INSERT INTO account(artist_id,platform,account_uid) VALUES (1,'K','old');
    INSERT INTO source_priority(dimension,source,position) VALUES ('image','K',3)`);
  const { platformClient } = createPlatformAccess(db, { credentialKey: 'fixture' });
  assert.equal(platformClient('K'), null);
  assert.equal(db.prepare("SELECT count(*) AS n FROM source_priority WHERE source='K'").get().n, 0);
  assert.equal(db.prepare("SELECT account_uid FROM account WHERE platform='K'").get().account_uid, 'old');
});

test('9 retired adapter stays absent and native sources precede S', context => {
  const { db, pool } = setup(context);
  assert.equal(createPlatformClientFactory(db)('K'), null);
  assert.equal(pool.formats.KONACHAN, undefined);
  assert.deepEqual(bindingSources(['S','R34','G']).slice(-3).map(row => row.badge), ['G','R34','S']);
});

test('1098 concurrent ports keep API pairs apart and reject malformed credentials', async context => {
  const { db, pool } = setup(context);
  for (const platform of ['G','R34']) {
    for (const [accountUid, credential] of [['0','key'],['a','key'],['1','a b'],['1','key&user_id=2']]) {
      assert.throws(() => pool.save({ platform, accountUid, credential }));
    }
  }
  for (const [platform, accountUid] of [['G','2114945'],['G','2114954'],['R34','7182005']]) {
    pool.save({ platform, accountUid, credential: 'key' + accountUid });
  }
  const sent = [];
  const clients = createPlatformClientFactory(db, async function* (query) {
    sent.push(query);
    yield { id: 7, file_url: 'https://cdn.test/7.png', tags: 'art sky', tags_artist: 'art' };
  }, pool);
  const replies = await Promise.all([['G',7911],['G',7912],['R34',7913]].map(([site, port]) =>
    clients(site).fetchPosts({ tags: 'art', egress: { kind: 'port', port }, fullCatalog: true })));
  assert.ok(replies.every(reply => reply.works[0].artistTag === 'art'));
  assert.deepEqual(sent.map(row => row.auth['user-id']).sort(), ['2114945','2114954','7182005']);
  for (const row of sent) {
    assert.equal(row.auth['api-key'], 'key' + row.auth['user-id']);
    assert.match(row.url, /^https:\/\/(gelbooru.com|rule34.xxx)\/index.php\?page=post&s=list&tags=art$/);
    assert.match(row.proxy, /:791[123]$/);
  }
  assert.ok(!JSON.stringify(pool.list()).includes('key211'));
  const egress = { kind: 'port', port: 7911, accountUid: '2114954' };
  await clients('G').fetchPosts({ tags: 'art', egress });
  assert.equal(sent.at(-1).auth['user-id'], egress.accountUid);
  pool.enable(pool.list().find(row => row.accountUid === egress.accountUid).id, false);
  assert.equal((await clients('G').fetchPosts({ tags: 'art', egress })).outcome, 'auth_invalid');
  assert.equal(sent.length, 4);
});

test('594 R34 profile uses the bound site route and never probes anonymously', async context => {
  const { db, pool } = setup(context);
  const sent = [];
  const clients = createPlatformClientFactory(db, async function* (query) { sent.push(query); }, pool, {
    runSite: (site, request) => request({ kind: 'port', port: 7897, accountUid: '43' }),
  });
  const request = profileRequester(clients);
  assert.equal((await request('R34', 'art')).errorKind, 'auth_invalid');
  assert.equal(sent.length, 0);
  for (const accountUid of ['42','43']) pool.save({ platform: 'R34', accountUid, credential: 'fixture' });
  assert.equal((await request('R34', 'art')).status, 200);
  assert.equal(sent[0].auth['user-id'], '43');
  assert.equal(sent[0].proxy, 'http://127.0.0.1:7897');
});

test('25 only a single matching artist tag supplies a first-party bridge', async context => {
  const { db, pool } = setup(context);
  db.exec("INSERT INTO artist_name(artist_id,name) VALUES (1,'art'),(2,'other')");
  for (const platform of ['G','R34']) pool.save({ platform, accountUid: '42', credential: 'key' });
  const clients = createPlatformClientFactory(db, async function* (query) {
    const tag = new URL(query.url).searchParams.get('tags');
    yield { id: 7, tags_artist: tag === 'art' ? 'art' : 'other second', source: 'https://x.com/author/status/7', file_url: 'https://cdn.test/7.jpg' };
  }, pool);
  const request = profileRequester(clients, async () => ({ status: 200, body: '[]' }));
  const index = await createProfileCache(db)(request, Infinity);
  assert.deepEqual(index.byAccount('TWITTER:author').map(row => row.site).sort(), ['G','R34']);
  assert.deepEqual(index.byName('other'), []);
  assert.ok(index.links({ site: 'R34', uid: 'art' }).some(link => link.raw === 'https://x.com/author/status/7'));
});
