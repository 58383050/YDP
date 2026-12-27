// HTTP 服务器通用契约测试（进程级黑盒，零 src/server/*.js 内部导入）。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer, REPO_ROOT } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after);

test('m0-http-json-route-404-and-csp', async () => {
  const srv = getServer();

  const health = await srv.request('GET', '/api/health');
  assert.equal(health.status, 200);
  assert.match(health.headers.get('content-type') ?? '', /application\/json/);
  assert.equal(health.text, '{"status":"ok"}');
  assert.equal(health.headers.get('content-security-policy'), "connect-src 'self'");

  const panel = await srv.request('GET', '/api/artist-panel');
  assert.equal(panel.status, 200);
  assert.match(panel.headers.get('content-type') ?? '', /application\/json/);
  assert.equal(Array.isArray(panel.body?.artists), true);

  const missing = await srv.request('GET', '/api/nope');
  assert.equal(missing.status, 404);
  assert.equal(missing.text, '{"error":"not_found"}');

  const wrongMethod = await srv.request('POST', '/api/health');
  assert.equal(wrongMethod.status, 404);
});

test('m0-http-static-serves-index-and-404s-unknown', async () => {
  const srv = getServer();
  const hasDist = fs.existsSync(path.join(REPO_ROOT, 'dist', 'web', 'index.html'));

  if (hasDist) {
    const root = await srv.request('GET', '/');
    assert.equal(root.status, 200);
    assert.match(root.headers.get('content-type') ?? '', /text\/html/);
    assert.match(root.text, /<!doctype html>|<html/i);

    const assetsDir = path.join(REPO_ROOT, 'dist', 'web', 'assets');
    if (fs.existsSync(assetsDir)) {
      const jsAsset = fs.readdirSync(assetsDir).find((name) => name.endsWith('.js'));
      if (jsAsset) {
        const asset = await srv.request('GET', `/assets/${jsAsset}`);
        assert.equal(asset.status, 200);
        assert.match(asset.headers.get('content-type') ?? '', /javascript/);
      }
    }
  }

  const missing = await srv.request('GET', '/nope.html');
  assert.equal(missing.status, 404);

  // 原始请求行 "/..//package.json" 经 URL 解析越出 staticRoot，必须被 400 bad_path 拦截。
  const traversal = await srv.rawRequest({ path: '/..//package.json' });
  assert.equal(traversal.status, 400);
  assert.equal(traversal.text, '{"error":"bad_path"}');
});

test('m0-http-static-parent-is-file-returns-404', async () => {
  const srv = getServer();
  // index.html 是文件而非目录，其子路径访问产生 ENOTDIR，必须落 404 而非 500。
  const res = await srv.request('GET', '/index.html/sub.js');
  assert.equal(res.status, 404);
  assert.equal(res.text, '{"error":"not_found"}');
});
