import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { listenFree } from '../_listen.js';
import { createPixivClient } from '../../../src/server/platform/adapters/pixiv.js';
import { verifyPixivSession } from '../../../src/server/platform/accounts/pixiv-session.js';
import { pixivHomepage } from './_fixture.js';

test('1098 HTTP and browser verification share the import deadline', async () => {
  const result = await verifyPixivSession({
    baseUrl, cookies, egress, uid: '777', timeoutMs: 1000,
    request: async () => {
      await new Promise(resolve => setTimeout(resolve, 30));
      return challenge;
    },
    readBrowserHomepage: async (_url, options) => {
      assert.ok(options.timeoutMs > 0 && options.timeoutMs < 990);
      return challenge;
    },
  });
  assert.equal(result.reason, 'status_403');
});

test('1098 browser timeout after a completed HTTP exchange is not a proxy timeout', async () => {
  const response = await verifyPixivSession({
    baseUrl, cookies, egress, uid: '777', request: async () => challenge,
    readBrowserHomepage: async () => { throw new DOMException('navigation', 'TimeoutError'); },
  });
  assert.equal(response.reason, 'browser_verification_timeout');
});

const baseUrl = 'https://www.pixiv.net';
const cookies = 'PHPSESSID=777_sample; cf_clearance=sample';
const egress = { kind: 'port', port: 7911 };
const challenge = { status: 403, headers: { cfMitigated: 'challenge' } };

test('1098 Pixiv 作品与回链作者查询沿用已核验会话的请求头', async t => {
  const server = createServer((req, res) => {
    const headers = req.headers;
    if (headers.referer !== origin + '/' || !headers['user-agent']?.startsWith('Mozilla/')
      || headers.cookie !== cookies || headers['x-test'] !== 'preserved') {
      res.writeHead(403, { 'cf-mitigated': 'challenge' }).end();
      return;
    }
    const body = req.url === '/ajax/illust/123' ? { id: '123', userId: '456' } : { userId: '456' };
    res.end(JSON.stringify({ error: false, body }));
  });
  const origin = 'http://127.0.0.1:' + await listenFree(server);
  t.after(() => server.close());
  const client = createPixivClient({ origin, headers: { 'x-test': 'preserved' } });
  const work = await client.fetchIllust('123', { cookies });
  assert.equal(work.outcome, 'ok');
  assert.equal(work.illust.sourceWorkId, '456');
  const author = await client.fetchUser(work.illust.sourceWorkId, { cookies });
  assert.equal(author.user?.uid, '456');
});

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
