import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyPixivSession } from '../../../src/server/platform/accounts/pixiv-session.js';
import { pixivHomepage } from './_fixture.js';

const baseUrl = 'https://www.pixiv.net';
const cookies = 'PHPSESSID=777_sample; cf_clearance=sample';
const egress = { kind: 'port', port: 7911 };
const challenge = { status: 403, headers: { cfMitigated: 'challenge' } };

test('1098 Pixiv verifies the signed-in homepage on 7911 with the navigation request headers', async () => {
  const response = await verifyPixivSession({
    baseUrl, cookies, egress, uid: '777',
    request: async (url, options) => {
      assert.equal(url, `${baseUrl}/`);
      assert.deepEqual(options.egress, egress);
      assert.equal(options.headers.cookie, cookies);
      assert.equal(options.headers.referer, `${baseUrl}/`);
      assert.match(options.headers['user-agent'], /^Mozilla\//);
      return { status: 200, body: pixivHomepage({ id: '777', name: 'verified' }) };
    },
  });
  assert.deepEqual(response, { ok: true, uid: '777', username: 'verified' });
});

test('1098 Pixiv challenge reads the home page on the same port and verifies signed-in identity', async () => {
  const response = await verifyPixivSession({
    baseUrl, cookies, egress, uid: '777', request: async () => challenge,
    readBrowserHomepage: async (url, options) => {
      assert.equal(url, `${baseUrl}/`);
      assert.equal(options.cookies, cookies);
      assert.deepEqual(options.egress, egress);
      return { status: 200, body: pixivHomepage({ id: '777', name: 'verified' }) };
    },
  });
  assert.deepEqual(response, { ok: true, uid: '777', username: 'verified' });
});

test('1098 browser HTTP 200 cannot bind another Pixiv user', async () => {
  const response = await verifyPixivSession({
    baseUrl, cookies, egress, uid: '777', request: async () => challenge,
    readBrowserHomepage: async () => ({
      status: 200, body: pixivHomepage({ id: '999', name: 'different' }),
    }),
  });
  assert.deepEqual(response, { ok: false, reason: 'identity_mismatch' });
});
