import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createGalleryAccounts } from '../../../src/server/platform/accounts/gallery-accounts.js';
import { createPlatformClientFactory } from '../../../src/server/wiring/platform-clients.js';
import { profileRequester } from '../../../src/server/wiring/startup-identity.js';
import { createProfileCache } from '../../../src/server/identity/profile-cache.js';

test('594 real extractor timing and authenticated transport preserve response facts', () => {
  const script = `
import runpy
from gallery_dl import extractor
from unittest.mock import patch
from requests import Response
worker = runpy.run_path('src/server/platform/gallery-worker.py')
for url, interval, sleep in [('https://konachan.com/post?tags=a', .8, .2), ('https://danbooru.donmai.us/posts?tags=a', .8, .2), ('https://www.pixiv.net/artworks/1', 1.6, .5), ('https://www.artstation.com/artist', 1.5, .5), ('https://x.com/artist/media', '1.5-3.0', 1)]:
    engine = extractor.find(url)
    worker['configure'](engine, {})
    assert engine.config('sleep-request') == interval, engine.category
    assert engine.config('sleep') == sleep
    engine.initialize()
    if engine.category == 'twitter':
        assert [engine._interval_429(n) for n in range(1,6)] == [30,60,120,240,300]
    elif engine.category != 'pixiv': assert engine._interval_429(1) == 60
response = Response()
response.status_code = 429
response.url = 'https://www.pixiv.net/ajax/illust/5/pages'
response.headers['Retry-After'] = '92'
response._content = b'{}'
with patch('requests.Session.request', return_value=response) as send:
    result = worker['request_data']({'url': response.url, 'platform':'P', 'headers':{'cookie':'PHPSESSID=fixture'}, 'timeoutMs':5000})
    assert result['status'] == 429 and result['headers']['retry-after'] == '92'
    assert send.call_count == 1 and send.call_args.kwargs['headers']['cookie'] == 'PHPSESSID=fixture'
`;
  const result = spawnSync(process.env.R275_PYTHON || 'python', ['-B', '-c', script], { encoding:'utf8', windowsHide:true });
  assert.equal(result.status, 0, result.stderr);
});

test('1098 KONACHAN account is verified and injected only on K', async context => {
  const db = openDatabase(':memory:');
  context.after(() => db.close());
  migrate(db);
  const accounts = createGalleryAccounts(db, 'fixture', async query => {
    assert.equal(query.platform, 'KONACHAN');
    return 'valid';
  });
  accounts.save({ platform: 'KONACHAN', accountUid: 'artist', credential: '.konachan.com\tTRUE\t/\tTRUE\t0\tsession\tfixture' });
  const queries = [];
  const clients = createPlatformClientFactory(db, async function* (query) { queries.push(query); }, accounts);
  for (const source of ['K', 'Y']) await clients(source).fetchPosts({ tags: 'artist', fullCatalog: true });
  assert.deepEqual(queries[0].auth, { domain: 'konachan.com', cookies: { session: 'fixture' } });
  assert.equal(queries[1].auth, undefined);
});

test('9 K profile fallback keeps its own cursor across restarts without credentials', async context => {
  const db = openDatabase(':memory:');
  context.after(() => db.close());
  const clients = { profileOrigins: () => new Map([['K', 'https://konachan.com']]) };
  const urls = [];
  const request = profileRequester(clients, async (url, options) => {
    const target = new URL(url);
    urls.push([target.host, target.searchParams.get('page')]);
    if (target.host === 'konachan.com') return { ok: true, status: 403 };
    assert.equal(options.headers?.cookie, undefined);
    const rows = urls.length === 2 ? Array.from({ length: 25 }, (_, index) => ({ id: index + 1, name: 'artist' + index })) : [];
    return { ok: true, status: 200, body: JSON.stringify(rows) };
  });
  await createProfileCache(db)(request, 1);
  const index = await createProfileCache(db)(request, Infinity);
  assert.deepEqual(urls, [['konachan.com', '1'], ['konachan.net', '1'], ['konachan.net', '2']]);
  assert.equal(index.byName('artist1').length, 1);
});
