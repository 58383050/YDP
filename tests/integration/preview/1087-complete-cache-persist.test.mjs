// seq 100/101/1086/1087/1088 / G-CAND-106/107/109/110：已完成且校验过的详情缓存
// 跨进程重建可复用；未校验字节（text/plain 等）不得当作完整缓存。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createPreviewCache } from '../../../src/server/preview/cache.js';
import { createHdFetcher } from '../../../src/server/preview/hd.js';
import { listenFree } from '../_listen.js';

function memoryStore() {
  const entries = new Map();
  return {
    read: (key) => entries.get(key) ?? null,
    write: (key, entry) => entries.set(key, { ...entry }),
    remove: (key) => entries.delete(key),
  };
}

test('1087 退出 clear 后重建缓存实例仍复用已完成校验缓存', async () => {
  const store = memoryStore();
  let calls = 0;
  const make = () => createPreviewCache({
    fetchPreview: async () => {
      calls += 1;
      return { ok: true, body: Buffer.from([7]), contentType: 'image/png' };
    },
    store,
  });
  const first = make();
  await first.get({ workId: 1, pageKey: 'p0', scope: 'P:u1' });
  first.clear();
  const restarted = make();
  const again = await restarted.get({ workId: 1, pageKey: 'p0', scope: 'P:u1' });
  assert.equal(calls, 1, '已完成缓存不因进程退出清理而丢失');
  assert.deepEqual([...again.body], [7]);
});

test('1087 text/plain 响应不得当作完整缓存复用', async (t) => {
  let requests = 0;
  const server = http.createServer((req, res) => {
    requests += 1;
    res.writeHead(200, { 'Content-Type': 'text/plain' }).end('not an image');
  });
  const port = await listenFree(server);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const origin = `http://127.0.0.1:${port}`;
  const hd = createHdFetcher({
    factsOf: () => ({
      workId: 1, pageKey: 'p0', relPath: null,
      versions: [{ source: 'P', sourcePid: '1', status: 'ok' }],
    }),
    priority: { pick: () => 'P' },
    clients: () => ({
      fetchIllustPages: async () => ({ ok: true, pages: [{ originUrl: `${origin}/img` }] }),
    }),
    session: () => ({ cookies: 'session-cookie', accountUid: 'u1' }),
    readBytes: () => Buffer.alloc(0),
  });
  const cache = createPreviewCache({
    fetchPreview: hd.fetchPreview,
    fetchPrefetch: hd.fetchPrefetch,
    store: memoryStore(),
  });
  const args = { workId: 1, pageKey: 'p0', scope: 'P:u1' };
  const first = await cache.get(args);
  assert.equal(first.ok, false, 'text/plain 不得标为完整缓存');
  const second = await cache.get(args);
  assert.equal(second.ok, false);
  assert.equal(requests, 2, '未校验字节不入缓存，下一次重新取');
});
