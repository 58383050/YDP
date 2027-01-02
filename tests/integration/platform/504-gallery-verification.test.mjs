import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { fixture, cookie } from './_gallery-accounts.mjs';

test('504 real X cookie through encrypted storage and native worker', { skip: !process.env.R275_X_COOKIE_FILE }, async context => {
  const pool = fixture(context).load();
  const credential = await readFile(process.env.R275_X_COOKIE_FILE, 'utf8');
  const { id } = pool.save({ ...cookie, credential });
  assert.deepEqual(await pool.verify(id), { loginState: 'valid' });
});

test('504 token formats reach probe and extraction, network failures do not invalidate accounts', async context => {
  const { pool } = await fixture(context, async ({ auth, platform }) => {
    if (platform === 'BLUESKY') {
      assert.equal(auth.username, 'artist.test');
      assert.equal(auth.password, 'app-pass');
    } else {
      assert.equal(auth['access-token'], 'bearer');
      if (platform === 'TUMBLR') assert.equal(auth['access-token-secret'], 'pair');
    }
    return 'valid';
  });
  for (const platform of ['BLUESKY', 'PAWOO', 'MISSKEY', 'TUMBLR', 'SKEB']) {
    const credential = { BLUESKY:'app-pass', TUMBLR:'bearer pair' }[platform] ?? 'bearer';
    pool.save({ platform, accountUid:'artist.test', credential });
    const auth = await pool.run(platform, undefined, data => data);
    assert.equal(auth.password ?? auth['access-token'], credential.split(' ')[0]);
    await assert.rejects(pool.run(platform, undefined, () => { throw Object.assign(new Error(), { outcome:'timeout' }); }),
      { outcome:'timeout' });
    assert.equal(pool.list().at(-1).loginState, 'valid');
  }
});

test('504 transient rechecks report uncertainty without erasing a valid login', async context => {
  const { pool, load } = fixture(context);
  const { id } = pool.save(cookie);
  await pool.verify(id);
  for (const outcome of ['gallery_unavailable', 'timeout']) {
    let attempts = 0;
    const accounts = load(async () => {
      attempts++;
      throw Object.assign(Error(outcome), { outcome });
    });
    assert.equal((await accounts.verify(id)).loginState, 'unknown');
    assert.equal(pool.list()[0].loginState, 'valid');
    assert.equal(await accounts.run('TWITTER', null, auth => Boolean(auth)), true);
    assert.equal(attempts, 1);
  }
  const revoked = load(async () => ({ loginState: 'unknown', httpStatus: 401 }));
  assert.equal((await revoked.verify(id)).loginState, 'lapsed');
  assert.equal(pool.list()[0].loginState, 'lapsed');
});

test('504 concurrent catalogs share verification while cancellation stays local', async context => {
  const check = Promise.withResolvers();
  let attempts = 0;
  const { pool } = fixture(context, () => {
    attempts++;
    return check.promise;
  });
  pool.save(cookie);
  const first = new AbortController();
  const run = signal => pool.run('TWITTER', null, () => 'ok', null, { signal });
  const cancelled = assert.rejects(run(first.signal), { outcome: 'timeout' });
  const others = Array.from({ length: 59 }, () => run(new AbortController().signal));
  first.abort();
  check.resolve('valid');
  await cancelled;
  assert.deepEqual(await Promise.all(others), Array(59).fill('ok'));
  assert.equal(attempts, 1);
});

test('504 old verification cannot invalidate newly replaced credentials or dispatch after pause', async context => {
  const check = Promise.withResolvers();
  const { pool } = await fixture(context, () => check.promise);
  const { id } = pool.save(cookie);
  const pending = pool.verify(id);
  pool.save({ ...cookie, credential:'auth_token=replaced' });
  check.resolve('lapsed');
  await assert.rejects(pending, { status:409 });
  assert.equal(pool.list()[0].loginState, 'unknown');
  pool.enable(id, false);
  assert.equal(await pool.run('TWITTER', undefined, auth => auth), undefined);
});

test('504 worker verifies identity responses and refuses anonymous success or rate limit as proof', () => {
  const script = `
import runpy, requests, json
from unittest.mock import patch
from gallery_dl.extractor.twitter import TwitterAPI
worker = runpy.run_path('src/server/platform/gallery-worker.py')
def check(platform, auth, data, status=200):
    response = requests.Response()
    response.status_code = status
    response._content = (data if isinstance(data, str) else json.dumps(data)).encode()
    response.url = 'https://example.test/'
    with patch.dict(worker['verify'].__globals__, coordinate=lambda **message: None), patch('time.sleep'), patch.object(requests.adapters.HTTPAdapter, 'send', return_value=response), patch.object(TwitterAPI, '_transaction_id') as transaction:
        result = worker['verify'](dict(platform=platform, auth=auth, verify=True))
        if platform == 'TWITTER':
            assert transaction.called
        return result
cookie = dict(domain='x.com', cookies=dict(auth_token='sample', ct0='csrf'))
assert check('TWITTER', cookie, dict(data=dict(bookmark_timeline_v2=dict(timeline=dict(instructions=[]))))) == 'valid'
assert check('TWITTER', cookie, dict(screen_name='user')) == 'unknown'
assert check('TWITTER', cookie, dict(errors=[dict(message='Could not authenticate you')]), 401) == 'lapsed'
token = {'access-token':'example', 'access-token-secret':'pair'}
assert check('TUMBLR', token, dict(meta=dict(status=200),response=dict(blog=dict(followed=False)))) == 'valid'
assert check('TWITTER', cookie, dict(errors=[dict(message='Rate limit exceeded')]), 429) == 'unknown'
assert check('BLUESKY', dict(username='artist', password='test'), dict(error='RateLimitExceeded'), 429) == 'unknown'
assert check('BLUESKY', dict(username='artist', password='test'), dict(accessJwt='jwt', refreshJwt='refresh')) == 'valid'
assert check('MISSKEY', token, []) == 'valid'
assert check('PAWOO', token, [], 401) == 'lapsed'
assert check('PAWOO', token, []) == 'valid'
assert check('BILIBILI', cookie, dict(code=0, data=dict(profile=dict(mid=123)))) == 'valid'
assert check('BILIBILI', cookie, dict(code=-101)) == 'lapsed'
assert check('BILIBILI', cookie, dict(code=-412)) == 'unknown'
assert check('SKEB', token, []) == 'valid'
for site in ('SKEB', 'MISSKEY', 'PAWOO'):
    assert check(site, token, {}) == 'unknown'
    assert check(site, token, [], 403) == 'unknown'
    assert check(site, token, [], 429) == 'unknown'
assert check('WEIBO', cookie, dict(ok=1, data=dict(login=True, uid='1'))) == 'valid'
assert check('WEIBO', cookie, dict(ok=-100)) == 'lapsed'
assert check('WEIBO', cookie, dict(ok=1, data=dict(login=False))) == 'lapsed'
assert check('WEIBO', cookie, 'blocked', 403) == 'unknown'
assert check('WEIBO', cookie, 'bad gateway', 502) == 'unknown'
assert check('DEVIANTART', cookie, '<script>window.__CSRF_TOKEN__="t";</script>') == 'unknown'
assert check('DEVIANTART', cookie, 'Unauthorized', 401) == 'lapsed'
assert check('DEVIANTART', cookie, 'Request blocked.', 403) == 'unknown'
assert check('DEVIANTART', cookie, 'bad gateway', 502) == 'unknown'
for site in ('NEWGROUNDS','LOFTER','ARTSTATION'):
    assert check(site, cookie, 'login') == 'unknown'
    assert check(site, cookie, '<script>const route = "/logout"</script>') == 'unknown'
    assert check(site, cookie, '<a data-href="/logout" href="/login">Login</a>') == 'unknown'
    assert check(site, cookie, '<a href="https://example.org/logout">External</a>') == 'unknown'
    assert check(site, cookie, '<a href="/logout">Sign out</a>') == 'valid'`;
  const result = spawnSync(process.env.R275_PYTHON || 'python', ['-B', '-c', script], { encoding:'utf8', windowsHide:true });
  assert.equal(result.status, 0, result.stderr);
});

