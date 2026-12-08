// 135（G-CAND-142）：单条核实（verifyId）与目录共用同一条作品身份判定——
// 响应 id 不是正整数时，不得当作被请求的作品匹配成功。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createMoebooruClient } from '../../../src/server/platform/adapters/yandere.js';
import { listenFree } from '../_listen.js';

test('135 Y 单条核实 verifyId：响应 id 不是正整数时不得匹配', async (t) => {
  const responses = {
    'id:9601': [9601],
    'id:9602': true,
    'id:9603': 9603,
  };
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname !== '/post.json') return res.writeHead(404).end();
    return res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({
      posts: [{ id: responses[url.searchParams.get('tags')], tags: 'a_artist', md5: 'm' }],
      tags: { a_artist: 'artist' },
    }));
  });
  const port = await listenFree(server);
  t.after(() => new Promise((resolve) => {
    server.close(resolve);
    server.closeAllConnections();
  }));

  const client = createMoebooruClient({ origin: `http://127.0.0.1:${port}` });
  for (const id of ['9601', '9602']) {
    const r = await client.fetchPostTags({ id, verifyId: true });
    assert.equal(r.ok, false, `${id}: 非作品 ID 不得匹配被请求作品`);
    assert.equal(r.outcome, 'identity_mismatch');
  }
  const ok = await client.fetchPostTags({ id: '9603', verifyId: true });
  assert.equal(ok.ok, true, '正整数 id 仍按原契约匹配');
  assert.equal(ok.tags.a_artist, 'artist');
});
