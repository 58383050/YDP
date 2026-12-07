// seq 88 HTTP 入口：POST /api/sources/instances 是实例登记的唯用户面；
// 本文件从 HTTP 侧回归 K 固定域拒绝、验收通过后的 active 回执与 GET /api/sources。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import sharp from 'sharp';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { createSourceRoutes } from '../../../src/server/platform/source-routes.js';
import { createHandler } from '../../../src/server/http.js';
import { listenFree } from '../_listen.js';

const PNG = await sharp({
  create: { width: 1700, height: 770, channels: 3, background: { r: 255, g: 255, b: 255 } },
}).png().toBuffer();

async function startBooru(t) {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname === '/data/1.jpg') {
      res.writeHead(200, { 'Content-Type': 'image/png' }).end(PNG);
      return;
    }
    if (url.pathname === '/post.json') {
      if (url.searchParams.get('login') === 'invalid') {
        res.writeHead(403, { 'Content-Type': 'application/json' }).end('[]');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' })
        .end(JSON.stringify([{ id: 1, md5: 'a', file_url: `http://${req.headers.host}/data/1.jpg` }]));
      return;
    }
    if (url.pathname === '/tag.json' || url.pathname === '/artist.json') {
      res.writeHead(200, { 'Content-Type': 'application/json' }).end('[]');
      return;
    }
    res.writeHead(404).end();
  });
  const port = await listenFree(server);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  return `http://127.0.0.1:${port}`;
}

async function boot(t) {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());
  const registry = createAdapterRegistry(db);
  const server = http.createServer(createHandler({
    routes: createSourceRoutes({ registry }),
    staticRoot: null,
  }));
  const port = await listenFree(server);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  return { base: `http://127.0.0.1:${port}`, registry };
}

async function post(base, path, body) {
  const res = await fetch(base + path, {
    method: 'POST',
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

test('88 HTTP POST /api/sources/instances 拒绝 K 改写固定目标域', async (t) => {
  const { base, registry } = await boot(t);
  const origin = await startBooru(t);
  const res = await post(base, '/api/sources/instances', { source: 'K', origin });
  assert.equal(res.status, 400);
  assert.equal(res.body.error, 'fixed_source_origin');
  assert.equal(registry.getState('K').state, 'pending_verification');
  assert.equal(registry.getState('K').target_domain, 'https://konachan.com');
});

test('88 HTTP POST /api/sources/instances 验收通过后回执 active 适配器', async (t) => {
  const { base, registry } = await boot(t);
  const origin = await startBooru(t);
  const res = await post(base, '/api/sources/instances', { source: 'X', origin });
  assert.equal(res.status, 200);
  assert.equal(res.body.passed, true);
  assert.deepEqual(res.body.adapter, { source: 'X', state: 'active', targetDomain: origin });
  assert.equal(registry.getState('X').state, 'active');
  const listed = await (await fetch(`${base}/api/sources`)).json();
  assert.deepEqual(listed.sources.find((row) => row.source === 'X'), {
    source: 'X', state: 'active', targetDomain: origin,
  });
});
