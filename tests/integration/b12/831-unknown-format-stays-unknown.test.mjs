// R-10 补充 §12：格式未识别、网络/HTTP 异常一律「未知」，不得产出 not-found 或 absent。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mockEgress, postJson, startIdentifyApp } from './_identify-harness.js';
import { identityFixture } from '../identity/_fixture.js';
import { listenFree } from '../_listen.js';
import { createIdentifyRoutes } from '../../../src/server/identity/identify.js';
import { createHandler } from '../../../src/server/http.js';

async function startIdentify(t, platformHandler = null) {
  const { repo } = identityFixture(t);
  let platformBase = '';
  if (platformHandler) {
    const platform = http.createServer(platformHandler);
    const platformPort = await listenFree(platform);
    t.after(() => {
      platform.closeAllConnections();
      platform.close();
    });
    platformBase = `http://127.0.0.1:${platformPort}`;
  }
  const server = http.createServer(
    createHandler({
      routes: createIdentifyRoutes({ repo, baseUrl: platformBase }),
      staticRoot: null,
    }),
  );
  const port = await listenFree(server);
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  return {
    repo,
    base: `http://127.0.0.1:${port}`,
    platformBase,
  };
}

async function identify(base, url) {
  const response = await fetch(`${base}/api/identify`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ url }),
  });
  return { status: response.status, body: await response.json() };
}

test('831 未识别格式保留未知：裸简写路径不产出 absent/not-found', async (t) => {
  const { repo, base, platformBase } = await startIdentify(t, (_req, res) => {
    res.writeHead(200, { 'content-type': 'text/html' });
    res.end('<html>unknown</html>');
  });
  const result = await identify(base, `${platformBase}/illust/123`);
  assert.equal(result.status, 200);
  assert.equal(result.body.outcome, 'uncertain');
  assert.deepEqual(result.body.candidates, []);
  assert.deepEqual(repo.listAllAccounts(), []);
});

test('831 未知域的 users 路径不能当作可访问的 Pixiv 入口', async (t) => {
  const { repo, base } = await startIdentify(t);
  const result = await identify(base, 'http://127.0.0.1:1/users/18026');
  assert.equal(result.body.outcome, 'uncertain', '未知站点不按 Pixiv 主页访问');
  assert.deepEqual(result.body.candidates, []);
  assert.deepEqual(repo.listAllAccounts(), []);
});

test('831 已识别的可信短链连接失败明确不可访问', async t => {
  const { repo, db } = identityFixture(t);
  const agent = mockEgress(t);
  agent.get('https://pixiv.me').intercept({ path: '/offline' }).replyWithError(new Error('offline'));
  const port = await startIdentifyApp(t, { repo, db }, 'https://www.pixiv.net');
  const result = await postJson(port, { url: 'https://pixiv.me/offline', artistId: repo.createArtist() });
  agent.assertNoPendingInterceptors();
  assert.equal(result.status, 200);
  assert.equal(result.body.outcome, 'unreachable');
  assert.deepEqual(result.body.candidates, []);
  assert.deepEqual(repo.listAllAccounts(), []);
});
