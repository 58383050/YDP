// 第六阶段补充：用 127.0.0.1 回环服务计数真实发起数，证明详情缓存命中不再产生网络请求。
// 不访问外站、不写共享数据；请求次数由服务端实际收到次数统计。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createPreviewCache } from '../../../src/server/preview/cache.js';

async function startFixture() {
  const requests = [];
  const server = http.createServer((request, response) => {
    requests.push({ url: request.url, at: Date.now() });
    response.writeHead(200, { 'content-type': 'image/png' });
    response.end(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const { port } = server.address();
  return { requests, origin: `http://127.0.0.1:${port}`, server };
}

test('phase6 缓存命中不产生第二次真实网络发起', async context => {
  const fixture = await startFixture();
  context.after(() => new Promise(resolve => fixture.server.close(resolve)));
  const cache = createPreviewCache({
    fetchPreview: async ({ workId, pageKey, scope }) => {
      const url = `${fixture.origin}/${encodeURIComponent(scope)}/${workId}/${pageKey}.png`;
      const response = await fetch(url);
      return {
        ok: response.ok,
        body: Buffer.from(await response.arrayBuffer()),
        contentType: response.headers.get('content-type'),
      };
    },
  });
  const key = { workId: 640, pageKey: 'p0', scope: 'Y:u1' };

  const first = await cache.get(key);
  const second = await cache.get(key);

  assert.equal(first.ok, true);
  assert.deepEqual(second.body, first.body);
  assert.equal(fixture.requests.length, 1, '同一缓存键只允许一次真实发起');
  assert.equal(fixture.requests[0].url, '/Y%3Au1/640/p0.png');

  const otherScope = await cache.get({ ...key, scope: 'Y:u2' });
  assert.equal(otherScope.ok, true);
  assert.equal(fixture.requests.length, 2, '不同作用域不得复用他人缓存');
});
