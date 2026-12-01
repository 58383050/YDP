// B12 M3 r15 F-04：只接受正确端点的响应；非请求端点（含站外）的正文不得当身份观测。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

import { createArtistExistenceProbe } from '../../../src/server/identity/artist-existence.js';
import { createPixivClient } from '../../../src/server/platform/adapters/pixiv.js';
import { listenFree } from '../../integration/_listen.js';

function listen(t, handler) {
  const server = http.createServer(handler);
  return listenFree(server).then((port) => {
    t.after(() => {
      server.closeAllConnections();
      server.close();
    });
    return `http://127.0.0.1:${port}`;
  });
}

test('946 r15 F-04 存在性探针丢弃非请求端点的正文', async () => {
  const probe = createArtistExistenceProbe({
    originOf: () => 'https://p.test',
    httpGet: async () => ({
      ok: true,
      status: 200,
      errorKind: null,
      finalUrl: 'https://elsewhere.audit.invalid/echo',
      redirectedOffDomain: true,
      wrongEndpoint: true,
      body: JSON.stringify({ error: false, body: { userId: '88', name: 'Redirected' } }),
      headers: {},
    }),
  }).probe;

  const result = await probe({ platform: 'P', uid: '88' });

  assert.equal(result.verdict, 'uncertain');
  assert.notEqual(result.name, 'Redirected');
});

test('946 r15 F-04 P 适配器不接受站外重定向的正文', async (t) => {
  const elsewhere = await listen(t, (req, res) => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: false, body: { userId: '88', name: 'Redirected', id: '101' } }));
  });
  const front = await listen(t, (req, res) => {
    res.writeHead(302, { location: `${elsewhere}${req.url}` });
    res.end();
  });
  const client = createPixivClient({ origin: front });

  const user = await client.fetchUser('88');
  const illust = await client.fetchIllust('101');

  assert.equal(user.ok, false);
  assert.equal(user.outcome, 'wrong_endpoint');
  assert.equal(illust.ok, false);
  assert.equal(illust.outcome, 'wrong_endpoint');
});

test('946 r15 F-04 同源正常响应仍可判存在', async (t) => {
  const origin = await listen(t, (req, res) => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: false, body: { userId: '88', name: 'Same' } }));
  });
  const user = await createPixivClient({ origin }).fetchUser('88');
  assert.equal(user.ok, true);
  assert.equal(user.user.name, 'Same');
});
