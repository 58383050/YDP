import test from 'node:test';
import assert from 'node:assert/strict';
import { galleryCredential } from '../../../src/server/platform/accounts/gallery-credential.js';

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
