import test from 'node:test';
import { historicalSchema } from '../_pre-045.js';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createGalleryAccounts } from '../../../src/server/platform/accounts/gallery-accounts.js';
import { createSitePorts } from '../../../src/server/platform/site-ports.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { createPlatformRoutes } from '../../../src/server/platform/routes.js';
import { createGalleryCatalog } from '../../../src/server/platform/gallery-catalog.js';

function setup(context, probe = async () => 'valid') {
  const db = openDatabase(':memory:');
  migrate(db);
  context.after(() => db.close());
  createPriorityResolver(db).registerGalleryBoorus();
  const gallery = createGalleryAccounts(db, 'fixture', probe);
  const sitePorts = createSitePorts({ db, wake() {}, launch: async () => {} });
  const routes = createPlatformRoutes({ sitePorts, galleryAccounts: gallery, login: { savedAccountUid: () => null, readPortAccount: () => null } });
  function call(method, body, port, platform) {
    const path = '/api/platform/ports' + (port !== undefined ? '/:port/account' : '');
    return routes.find(route => route.method === method && route.path === path).handler({
      res: { setHeader() {} }, params: { port }, body, query: new URLSearchParams(platform ? { platform } : {}),
    });
  }
  const snapshot = () => routes.find(route => route.path === '/api/platform/port-accounts').handler({ res: { setHeader() {} } });
  return { db, gallery, sitePorts, call, snapshot };
}

test('1098 dashboard isolates all gallery bindings and notes by site and port', async context => {
  const { gallery, sitePorts, call, snapshot } = setup(context);
  const platforms = Object.keys(gallery.formats);
  assert.equal(platforms.length, 14);
  for (const platform of platforms) {
    const [port] = sitePorts.list(platform);
    const credential = ['G', 'R34'].includes(platform) ? 'fixture' : platform === 'TUMBLR' ? 'token secret' : 'session=fixture';
    gallery.save({ platform, accountUid: '42', credential });
    call('PUT', { platform, accountUid: '42' }, port);
  }
  assert.equal((await snapshot())['G:7897']?.accountUid, '42');
  for (const platform of platforms) {
    const [port] = sitePorts.list(platform);
    call('PATCH', { platform, accountUid: '42', note: platform }, port);
  }
  const saved = await snapshot();
  for (const platform of platforms) {
    const [port] = sitePorts.list(platform);
    const account = await call('GET', undefined, port, platform);
    assert.deepEqual(account, saved[platform + ':' + port]);
    assert.equal(account.note, platform);
    assert.equal(account.savedLoginState, 'unknown');
    assert.equal(account.bound, true);
  }
  call('DELETE', { platform: 'G', accountUid: '42' }, 7897);
  assert.equal(await call('GET', undefined, 7897, 'G'), null);
  gallery.save({ platform: 'G', accountUid: '43', credential: 'fixture' });
  call('PUT', { platform: 'G', accountUid: '43' }, 7897);
  assert.throws(() => call('PATCH', { platform: 'G', accountUid: '42', note: 'stale' }, 7897), { status: 409 });
  assert.equal((await snapshot())['G:7897'].note, '');
});

test('212/1098 domestic defaults bind independently and verify without environment proxy', async context => {
  const proxies = [];
  const { gallery, sitePorts, call } = setup(context, async query => { proxies.push(query.proxy); return 'valid'; });
  for (const platform of ['BILIBILI', 'WEIBO', 'LOFTER']) {
    assert.deepEqual(sitePorts.list(platform), [0]);
    const { id } = gallery.save({ platform, accountUid: platform, credential: 'session=fixture' });
    await gallery.verify(id);
    call('PUT', { platform, accountUid: platform }, 0);
    assert.deepEqual(await sitePorts.run(platform, route => route), { kind: 'direct', accountUid: platform });
    sitePorts.remove({ source: platform, port: 0 });
    assert.deepEqual(sitePorts.list(platform), []);
    sitePorts.add({ source: platform, port: 0 });
    assert.equal(sitePorts.savedUid(platform, 0), null);
  }
  assert.deepEqual(proxies, [null, null, null]);
  assert.throws(() => sitePorts.add({ source: 'G', port: 0 }), /invalid/);
});

test('212 direct catalog disables proxy inheritance and custom proxy stays explicit', async () => {
  const proxies = [];
  const catalog = createGalleryCatalog(async function* (query) { proxies.push(query.proxy); }, 'BILIBILI');
  await catalog('42');
  await catalog('42', { kind: 'direct' });
  await catalog('42', { kind: 'port', port: 18765 });
  assert.deepEqual(proxies, [null, null, 'http://127.0.0.1:18765']);
});

test('1098 real v41 upgrade preserves sealed credentials and custom ports, then adds 042/049/050/051', async context => {
  const db = openDatabase(':memory:');
  context.after(() => db.close());
  historicalSchema(db, 41);
  createPriorityResolver(db).registerGalleryBoorus();
  const columns = (table) =>
    db.prepare('SELECT name FROM pragma_table_info(?)').all(table).map(({ name }) => name);
  assert.deepEqual(columns('site_port'), ['source', 'port', 'enabled']);
  assert.equal(columns('local_file').includes('scan_stamp'), false);
  assert.deepEqual(
    columns('work_source').filter((name) => ['parent_id', 'has_children', 'image_count'].includes(name)),
    [],
  );
  db.exec("INSERT INTO site_port VALUES('G', 18000, 1)");
  const gallery = createGalleryAccounts(db, 'fixture', async () => 'valid');
  gallery.save({ platform: 'G', accountUid: '9', credential: 'fixture' });
  gallery.save({ platform: 'R34', accountUid: '42', credential: 'sealed' });
  const saved = () => db.prepare('SELECT * FROM platform_credential ORDER BY account_id').all();
  const before = saved();
  migrate(db);
  assert.deepEqual(saved(), before);
  assert.deepEqual({ ...db.prepare('SELECT * FROM site_port').get() },
    { source: 'G', port: 18000, enabled: 1, gallery_account_id: null, gallery_note: '' });
  assert.ok(columns('site_port').includes('gallery_account_id'));
  assert.ok(columns('site_port').includes('gallery_note'));
  assert.ok(columns('local_file').includes('scan_stamp'));
  assert.deepEqual(
    columns('work_source').filter((name) => ['parent_id', 'has_children', 'image_count'].includes(name)),
    ['parent_id', 'has_children', 'image_count'],
  );
  const restored = createGalleryAccounts(db, 'fixture', async () => 'valid');
  assert.equal(await restored.run('G', undefined, auth => auth['api-key']), 'fixture');
  assert.deepEqual(await restored.run('R34', undefined, auth => auth), { 'api-key': 'sealed', 'user-id': '42' });
});

test('1098 native URLs and parameter strings derive UID and reject conflicts', async context => {
  const { gallery } = setup(context);
  for (const [platform, credential] of [['G', 'https://gelbooru.com/index.php?page=dapi&api_key=a%2Db&user_id=123'],
    ['R34', '&user_id=123&api_key=a-b']]) {
    gallery.save({ platform, credential });
    assert.deepEqual(await gallery.run(platform, undefined, auth => auth), { 'user-id': '123', 'api-key': 'a-b' });
  }
  assert.deepEqual(gallery.list().map(row => row.accountUid), ['123', '123']);
  for (const credential of ['&user_id=2&api_key=test', '?user_id=123&api_key=a&api_key=b',
    'https://rule34.xxx/index.php?user_id=123&api_key=test', '&api_key=test']) {
    assert.throws(() => gallery.save({ platform: 'G', accountUid: '123', credential }), { status: 400 });
  }
});

test('1098 shared ports are site-scoped, direct creation rolls back and only the bound credential runs', async context => {
  const { db, gallery, sitePorts, call } = setup(context);
  const saved = () => db.prepare('SELECT * FROM platform_credential ORDER BY account_id').all();
  for (const platform of ['G', 'R34', 'TWITTER']) {
    for (const accountUid of ['1', '2']) gallery.save({ platform, accountUid,
      credential: platform === 'TWITTER' ? `auth_token=${accountUid}` : `key${accountUid}` });
  }
  const before = saved();
  const bind = (platform, accountUid, port, create = false) => call('PUT', { platform, accountUid, create }, port);
  bind('G', '2', 7897);
  bind('R34', '1', 7897);
  bind('TWITTER', '2', 7897);
  assert.throws(() => bind('G', '1', 7897), { status: 409 });
  assert.throws(() => bind('G', '3', 17999, true), { status: 404 });
  assert.ok(!sitePorts.list('G').includes(17999));
  bind('G', '1', 17999, true);
  assert.throws(() => bind('TWITTER', '2', 17999), { status: 404 });
  const bindings = () => call('GET').filter(row => row.savedAccountUid);
  assert.equal(bindings().length, 4);
  for (const row of bindings().filter(item => item.port === 7897)) {
    const uid = await sitePorts.run(row.platform, route => gallery.run(row.platform, `http://127.0.0.1:${route.port}`,
      auth => auth['user-id'] ?? auth.cookies.auth_token, route.accountUid));
    assert.equal(uid, row.savedAccountUid);
  }
  await call('DELETE', { platform: 'R34', accountUid: '1' }, 7897);
  sitePorts.remove({ source: 'G', port: 17999 });
  assert.equal(bindings().length, 2);
  assert.deepEqual(saved(), before);
});
