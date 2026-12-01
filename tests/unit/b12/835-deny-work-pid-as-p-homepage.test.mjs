import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { identityFixture } from '../../integration/identity/_fixture.js';
import { listenFree } from '../../integration/_listen.js';
import { createIdentityRoutes } from '../../../src/server/identity/routes.js';
import { createIdentifyRoutes } from '../../../src/server/identity/identify.js';
import { createHandler } from '../../../src/server/http.js';
import { parseHomepageUrl } from '../../../src/server/platform/profile.js';
import { homepageUrl } from '../../../src/server/platform/profile.js';

async function call(base, path, body) {
  const res = await fetch(base + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

test('835 作品 PID 不得作为 P 主页输入：真实 POST /api/identify 拒绝且无绑定', async (t) => {
  const { repo } = identityFixture(t);
  const platform = http.createServer((_req, res) => {
    res.writeHead(200, { 'content-type': 'text/html' });
    res.end('<html>artwork page</html>');
  });
  const platformPort = await listenFree(platform);
  t.after(() => {
    platform.closeAllConnections();
    platform.close();
  });
  const server = http.createServer(createHandler({
    routes: [...createIdentityRoutes({ repo }), ...createIdentifyRoutes({ repo })],
    staticRoot: null,
  }));
  const port = await listenFree(server);
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const url = `http://127.0.0.1:${port}`;

  const baseOrigin = `http://127.0.0.1:${platformPort}`;
  const artworkUrl = `${baseOrigin}/artworks/12345678`;
  const canonicalUid = '7654321';
  const denial = await call(url, '/api/identify', { url: artworkUrl });
  assert.equal(denial.status, 200);
  assert.equal(denial.body.outcome, 'uncertain');
  assert.deepEqual(denial.body.candidates, [], '作品 PID 不得被解析成账号 UID');
  assert.deepEqual(repo.listAllAccounts(), []);
  assert.equal(parseHomepageUrl(artworkUrl, baseOrigin), null, '作品 PID 页反解不出账号标识');

  const accept = await call(url, '/api/identify', {
    platform: 'p',
    accountUid: canonicalUid,
  });
  assert.equal(accept.status, 200);
  assert.equal(accept.body.candidates[0].accountUid, canonicalUid);
  assert.match(homepageUrl('p', canonicalUid, baseOrigin), /\/profile\/p\/7654321$/);
});
