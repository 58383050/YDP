// B07 M1 seq 27 (G-CAND-32): 不新增跨电脑自动同步管理数据；备份与恢复域零同步入口、零出网。
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer, startMockHttp, REPO_ROOT } from '../../helpers/server-contract.mjs';

let mockHits = 0;
let mockServer = null;

before(async () => {
  mockServer = await startMockHttp(null, (_req, res) => {
    mockHits += 1;
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end('{}');
  });
});

after(async () => {
  await mockServer?.close();
});

const getServer = createSharedServer(before, after, {
  prefix: 'r275-27-',
  env: {
    get R275_PLATFORM_BASE_URL() { return mockServer?.baseUrl; },
  },
});

function readWebFiles(relDir) {
  const dir = path.join(REPO_ROOT, relDir);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((n) => n.endsWith('.js') || n.endsWith('.vue'))
    .map((n) => ({ name: `${relDir}/${n}`, text: fs.readFileSync(path.join(dir, n), 'utf8') }));
}

test('27 备份与恢复 HTTP 接口无 sync/remote/upload/cloud 入口，且备份过程零出网', async () => {
  const srv = getServer();
  const forbidden = [
    ['GET', '/api/backup/sync'],
    ['POST', '/api/backup/sync'],
    ['POST', '/api/backup/upload'],
    ['POST', '/api/backup/remote'],
    ['GET', '/api/backup/cloud'],
    ['POST', '/api/recovery/sync'],
    ['POST', '/api/recovery/upload'],
    ['POST', '/api/recovery/remote'],
  ];
  for (const [method, urlPath] of forbidden) {
    const res = await srv.request(method, urlPath, method === 'POST' ? {} : undefined);
    assert.ok(res.status === 404 || res.status === 405, `禁止同步端点 ${method} ${urlPath}，实际 ${res.status}`);
  }

  const hitsBefore = mockHits;
  const listRes = await srv.request('GET', '/api/backup/list');
  assert.equal(listRes.status, 200);
  const runRes = await srv.request('POST', '/api/backup/run', {});
  assert.equal(runRes.status, 200);
  assert.ok(fs.existsSync(runRes.body.file), '本地备份仍正常生成');
  assert.equal(mockHits, hitsBefore, '备份操作不得触发任何出网请求');
});

test('27 备份与恢复前端组件不含外部网络调用', () => {
  const files = [
    ...readWebFiles('src/web/settings'),
    ...readWebFiles('src/web/recovery'),
  ];
  assert.ok(files.length > 0, '非空扫描');
  for (const { name, text } of files) {
    assert.equal(
      /http-get|https?:\/\/|http\.request|https\.request|WebSocket|XMLHttpRequest/i.test(text),
      false,
      `${name} 不得含出网调用`,
    );
  }
});
