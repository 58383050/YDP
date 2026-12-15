import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fixture, cookie } from './_gallery-accounts.mjs';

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
worker = runpy.run_path('src/server/platform/gallery-worker.py')
def check(platform, auth, data, status=200):
    response = requests.Response()
    response.status_code = status
    response._content = json.dumps(data).encode()
    with patch.object(requests.Session, 'request', return_value=response) as request:
        result = worker['verify'](dict(platform=platform, auth=auth))
        assert request.call_args.kwargs['allow_redirects'] is False
        return result
cookie = dict(domain='x.com', cookies=dict(auth_token='sample'))
assert check('TWITTER', cookie, dict(screen_name='user')) == 'valid'
token = {'access-token':'example', 'access-token-secret':'pair'}
assert check('TUMBLR', token, dict(response=dict(user=dict(name='user')))) == 'valid'
assert check('BLUESKY', dict(username='artist', password='test'), dict(accessJwt='jwt')) == 'valid'
assert check('MISSKEY', token, dict(id='user')) == 'valid'
assert check('PAWOO', token, {}, 401) == 'lapsed'
assert check('PAWOO', token, {}, 429) == 'unknown'
assert check('BILIBILI', cookie, dict(data=dict(isLogin=False))) == 'lapsed'
assert check('BILIBILI', cookie, dict(data=dict(isLogin=True))) == 'valid'
assert check('WEIBO', cookie, {}) == 'unknown'
for site in ('DEVIANTART','NEWGROUNDS','LOFTER'):
    assert check(site, cookie, 'login') == 'unknown'
    assert check(site, cookie, '/logout') == 'valid'
assert check('SKEB', token, dict(id=123)) == 'valid'
assert check('ARTSTATION', cookie, dict(id=123)) == 'valid'`;
  const result = spawnSync(process.env.R275_PYTHON || 'python', ['-B', '-c', script], { encoding:'utf8', windowsHide:true });
  assert.equal(result.status, 0, result.stderr);
});

