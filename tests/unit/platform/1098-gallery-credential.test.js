import test from 'node:test';
import assert from 'node:assert/strict';
import { galleryCredential } from '../../../src/server/platform/accounts/gallery-credential.js';
import { readCookieHeader } from '../../../src/server/platform/accounts/cookie-header.js';

test('1098 OAuth1 token pairs and single access tokens cannot be interchanged', () => {
  const pair = galleryCredential('TUMBLR', 'user', 'token\nsecret');
  assert.equal(pair['access-token'], 'token');
  assert.equal(pair['access-token-secret'], 'secret');
  assert.throws(() => galleryCredential('TUMBLR', 'user', 'token'), { status:400 });
  assert.throws(() => galleryCredential('PAWOO', 'user', 'token secret'), { status:400 });
  assert.throws(() => galleryCredential('PAWOO', 'user', 'cache'), { status:400 });
});

test('1098 reject expired, malformed and unrelated Netscape entries and retain equals signs', () => {
  const read = value => galleryCredential('BILIBILI', 'user', value);
  assert.throws(() => read('.bilibili.com\tTRUE\t/\tTRUE\t1\tSESSDATA\told'));
  assert.throws(() => read('.evilbilibili.com\tTRUE\t/\tTRUE\t0\tSESSDATA\tother'));
  assert.deepEqual(read('api.bilibili.com\tTRUE\t/x\tTRUE\t0\tSESSDATA\ta=b').cookies, { SESSDATA: 'a=b' });
  assert.deepEqual(read('Cookie: SESSDATA=a=b').cookies, { SESSDATA: 'a=b' });
});

test('1098 accept browser cookie headers with JSON or quoted values and reject malformed headers', () => {
  const raw = 'Cookie: auth_token=tok1; g_state={"i_l":0,"i_b":"abc/def+1="}; personalization_id="v1_abc=="; ';
  assert.equal(
    readCookieHeader(raw),
    'auth_token=tok1; g_state={"i_l":0,"i_b":"abc/def+1="}; personalization_id="v1_abc=="'
  );
  const parsed = galleryCredential('TWITTER', 'tester', raw);
  assert.deepEqual(parsed.cookies, {
    auth_token: 'tok1',
    g_state: '{"i_l":0,"i_b":"abc/def+1="}',
    personalization_id: '"v1_abc=="',
  });
  for (const bad of ['', ';', 'auth_token', 'auth_token=a b', 'auth_token=ok\r\nX-Inject: 1', null]) {
    assert.throws(() => readCookieHeader(bad), { status: 400, message: 'invalid_cookie' });
  }
});
