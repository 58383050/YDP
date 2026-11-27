import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHandler } from '../../../src/server/http.js';
import { listenFree } from '../_listen.js';

function startServer(t, routes, staticRoot) {
  const server = http.createServer(createHandler({ routes, staticRoot }));
  return listenFree(server).then((port) => {
    t.after(() => server.close());
    return `http://127.0.0.1:${port}`;
  });
}

async function getJson(base, p) {
  const res = await fetch(base + p);
  return { status: res.status, type: res.headers.get('content-type'), csp: res.headers.get('content-security-policy'), body: await res.text() };
}

// fetch 会按 WHATWG URL 归一化路径，写不出含 ".." 的原始请求行；穿越防御需绕开归一化
function getRaw(base, rawPath) {
  return new Promise((resolve, reject) => {
    const url = new URL(base);
    const req = http.request(
      { host: url.hostname, port: url.port, method: 'GET', path: rawPath },
      (res) => {
        let body = '';
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => resolve({ status: res.statusCode, body }));
      },
    );
    req.on('error', reject);
    req.end();
  });
}

test('m0-http-json-route-404-and-csp', async (t) => {
  const routes = [
    { method: 'GET', path: '/api/health', handler: () => ({ status: 'ok' }) },
    { method: 'GET', path: '/api/echo/:id', handler: ({ params }) => ({ id: params.id }) },
  ];
  const base = await startServer(t, routes, null);

  const health = await getJson(base, '/api/health');
  assert.equal(health.status, 200);
  assert.match(health.type, /application\/json/);
  assert.equal(health.body, '{"status":"ok"}');
  assert.equal(health.csp, "connect-src 'self'");

  const echo = await getJson(base, '/api/echo/42');
  assert.equal(echo.status, 200);
  assert.equal(echo.body, '{"id":"42"}');

  const missing = await getJson(base, '/api/nope');
  assert.equal(missing.status, 404);
  assert.equal(missing.body, '{"error":"not_found"}');

  const wrongMethod = await fetch(base + '/api/health', { method: 'POST' });
  assert.equal(wrongMethod.status, 404);
});

test('m0-http-static-serves-index-and-404s-unknown', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-m0-static-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.writeFileSync(path.join(dir, 'index.html'), '<!DOCTYPE html><html><body>shell</body></html>');
  fs.mkdirSync(path.join(dir, 'assets'));
  fs.writeFileSync(path.join(dir, 'assets', 'a.js'), 'export {}');

  const base = await startServer(t, [], dir);

  const root = await getJson(base, '/');
  assert.equal(root.status, 200);
  assert.match(root.type, /text\/html/);
  assert.equal(root.body, '<!DOCTYPE html><html><body>shell</body></html>');

  const asset = await getJson(base, '/assets/a.js');
  assert.equal(asset.status, 200);
  assert.match(asset.type, /javascript/);

  const missing = await getJson(base, '/nope.html');
  assert.equal(missing.status, 404);

  // 原始请求行 "/..//package.json" 经 URL 解析得 pathname "//package.json"，
  // path.resolve 因此越出 staticRoot；fetch 无法构造该请求行（会被归一化）
  const traversal = await getRaw(base, '/..//package.json');
  assert.equal(traversal.status, 400);
  assert.equal(traversal.body, '{"error":"bad_path"}');
});

// R15：父路径是文件产生 ENOTDIR，应落 404；非 ENOENT/ENOTDIR 的失败不再被吞成 404。
test('m0-http-static-parent-is-file-returns-404', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-m0-static-parent-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }));
  fs.writeFileSync(path.join(dir, 'assets'), 'not a directory');

  const base = await startServer(t, [], dir);
  const res = await getJson(base, '/assets/a.js');
  assert.equal(res.status, 404);
  assert.equal(res.body, '{"error":"not_found"}');
});

// B05 M3 seq 109：在途 /api 请求计数供退出排空判定；静态资源不计。
test('m3-http-inflight counts api requests only and exposes read-only handle.inflight', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-m3-inflight-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.writeFileSync(path.join(dir, 'index.html'), 'shell');

  let release;
  const routes = [
    {
      method: 'GET',
      path: '/api/hold',
      handler: () =>
        new Promise((resolve) => {
          release = resolve;
        }),
    },
  ];
  const handler = createHandler({ routes, staticRoot: dir });
  const server = http.createServer(handler);
  const port = await listenFree(server);
  t.after(() => {
    server.closeAllConnections?.();
    server.close();
  });
  const base = `http://127.0.0.1:${port}`;
  assert.equal(typeof handler.inflight, 'function');
  assert.equal(handler.inflight(), 0);

  const pending = fetch(`${base}/api/hold`);
  while (handler.inflight() < 1) await new Promise((r) => setTimeout(r, 10));
  assert.equal(handler.inflight(), 1, '在途 /api 请求计入');

  await fetch(`${base}/`);
  assert.equal(handler.inflight(), 1, '静态资源不计入排空判据');

  release('{"ok":true}');
  await pending;
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(handler.inflight(), 0, 'finally 减一');
});
