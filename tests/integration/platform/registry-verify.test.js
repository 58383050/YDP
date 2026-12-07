// B02 M3 集成：实例验收流水线（§11 行 12；seq 88）。
// 分阶段开关假实例：各阶段可独立置 200/403/401/超时——状态机逐段推进/拒绝、
// 未通过不进「正式可用」、全通过置 active（60 (1)）。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { listenFree } from '../../integration/_listen.js';

const PNG = await sharp({
  create: { width: 1700, height: 770, channels: 3, background: { r: 255, g: 255, b: 255 } },
}).png().toBuffer();

// 假 Booru 实例：/post.json（正文样本与无效凭据拒绝可切换）、/artist.json；原图字节端点。
function fakeInstance(t, { mode = 'ok' } = {}) {
  const state = { mode };
  const requests = [];
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    requests.push({ path: u.pathname, query: Object.fromEntries(u.searchParams) });
    if (u.pathname === '/data/1.jpg') {
      res.writeHead(200, { 'Content-Type': 'image/png' }).end(PNG);
      return;
    }
    if (u.pathname === '/tag.json') {
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify([{ id: 1, name: 'tag' }]));
      return;
    }
    if (u.pathname === '/artist.json') {
      if (state.mode === 'fail_full_pipeline') {
        res.writeHead(500).end();
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify([{ id: 5, name: 'a' }]));
      return;
    }
    if (u.pathname === '/post.json') {
      // 认证阶段探测（无效凭据）必须被拒
      if (u.searchParams.get('login') === 'invalid' && u.searchParams.get('api_key') === 'invalid') {
        if (state.mode === 'fail_auth_open') {
          res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify([{ id: 1, md5: 'a', file_url: `http://${req.headers.host}/data/1.jpg` }]));
          return;
        }
        res.writeHead(403).end();
        return;
      }
      switch (state.mode) {
        case 'fail_legal':
          res.writeHead(403).end();
          return;
        case 'fail_protocol':
          res.writeHead(200, { 'Content-Type': 'text/html' }).end('<html>not booru</html>');
          return;
        default:
          res.writeHead(200, { 'Content-Type': 'application/json' }).end(
            JSON.stringify([{ id: 1, md5: 'a', file_url: `http://${req.headers.host}/data/1.jpg` }]),
          );
      }
      return;
    }
    res.writeHead(404).end();
  });
  return listenFree(server).then((port) => {
    t.after(() => new Promise((r) => server.close(r)));
    return { origin: `http://127.0.0.1:${port}`, requests, state, port };
  });
}

function freshDb(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b02-verify-'));
  const db = openDatabase(path.join(dir, 't.db'));
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return db;
}

test('§11 行 12：全阶段通过 → 置正式可用（active）；逐段有 outcome 记录', async (t) => {
  const db = freshDb(t);
  const instance = await fakeInstance(t);
  const registry = createAdapterRegistry(db);
  const result = await registry.runVerification('X', instance.origin);
  assert.equal(result.passed, true);
  assert.equal(registry.getState('X').state, 'active', '验收通过即初始态启用（60 (1)）');
  assert.equal(registry.getState('X').target_domain, instance.origin);
  assert.deepEqual(result.failed.map((f) => f.stage), [
    'protocol_compat',
    'identity_isolation',
    'auth',
    'original_image',
    'full_pipeline',
  ], '逐段推进（legal_access 通过不记 ok 行——失败即记）');
  assert.ok(instance.requests.some((r) => r.path === '/data/1.jpg'), '原图阶段真实取过字节');
});

test('§11 行 12：阶段失败即停、未通过不进正式可用——legal/protocol 阶段', async (t) => {
  const db = freshDb(t);
  const instance = await fakeInstance(t, { mode: 'fail_legal' });
  const registry = createAdapterRegistry(db);
  const r1 = await registry.runVerification('X', instance.origin);
  assert.equal(r1.passed, false);
  assert.equal(r1.failedStage, 'legal_access');
  assert.equal(registry.getState('X'), undefined, '未登记为可用');

  const instance2 = await fakeInstance(t, { mode: 'fail_protocol' });
  const r2 = await registry.runVerification('Y2', instance2.origin);
  assert.equal(r2.passed, false);
  assert.equal(r2.failedStage, 'protocol_compat');
  assert.equal(r2.failed[0].outcome, 'read_failed', '非 Booru 正文如实说明（HTML 不可解析为作品数组）');
});

test('§11 行 12：auth 阶段——无效凭据被放行的实例拒绝（无静默放行）；非 Booru 目标拒绝', async (t) => {
  const db = freshDb(t);
  const open = await fakeInstance(t, { mode: 'fail_auth_open' });
  const registry = createAdapterRegistry(db);
  const r = await registry.runVerification('X', open.origin);
  assert.equal(r.passed, false);
  assert.equal(r.failedStage, 'auth');
  assert.match(r.failed.find((f) => f.stage === 'auth').outcome, /expected_rejection_got_ok/);
  assert.throws(() => registry.validateInstanceInput(`${open.origin}/search?q=x`), /not_booru_protocol/);
});
