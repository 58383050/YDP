// B02 M3 集成：实例验收流水线（§11 行 12；seq 88）。
// 分阶段开关假实例：各阶段可独立置 200/403/401/超时——状态机逐段推进/拒绝、
// 未通过不进「正式可用」、全通过置 active（60 (1)）。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { createSharedServer, startMockHttp } from '../../helpers/server-contract.mjs';

const PNG = await sharp({
  create: { width: 1700, height: 770, channels: 3, background: { r: 255, g: 255, b: 255 } },
}).png().toBuffer();

const getApp = createSharedServer(before, after, { prefix: 'r275-b02-verify-' });

async function fakeInstance(t, { mode = 'ok' } = {}) {
  const state = { mode };
  const requests = [];
  const mock = await startMockHttp(t, (req, res) => {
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
  return { origin: mock.baseUrl, requests, state };
}

test('§11 行 12：全阶段通过 → 置正式可用（active）；逐段有 outcome 记录', async (t) => {
  const app = getApp();
  const instance = await fakeInstance(t);
  const res = await app.request('POST', '/api/sources/instances', { source: 'XV1', origin: instance.origin });
  assert.equal(res.status, 200);
  const result = res.body;
  assert.equal(result.passed, true);
  assert.deepEqual(result.adapter, { source: 'XV1', state: 'active', targetDomain: instance.origin });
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
  const app = getApp();
  const instance = await fakeInstance(t, { mode: 'fail_legal' });
  const r1 = (await app.request('POST', '/api/sources/instances', { source: 'XV2', origin: instance.origin })).body;
  assert.equal(r1.passed, false);
  assert.equal(r1.failedStage, 'legal_access');
  assert.equal(r1.adapter, null);

  const instance2 = await fakeInstance(t, { mode: 'fail_protocol' });
  const r2 = (await app.request('POST', '/api/sources/instances', { source: 'Y2', origin: instance2.origin })).body;
  assert.equal(r2.passed, false);
  assert.equal(r2.failedStage, 'protocol_compat');
  assert.equal(r2.failed[0].outcome, 'read_failed', '非 Booru 正文如实说明（HTML 不可解析为作品数组）');
});

test('§11 行 12：auth 阶段——无效凭据被放行的实例拒绝（无静默放行）；非 Booru 目标拒绝', async (t) => {
  const app = getApp();
  const open = await fakeInstance(t, { mode: 'fail_auth_open' });
  const r = (await app.request('POST', '/api/sources/instances', { source: 'XV3', origin: open.origin })).body;
  assert.equal(r.passed, false);
  assert.equal(r.failedStage, 'auth');
  assert.match(r.failed.find((f) => f.stage === 'auth').outcome, /expected_rejection_got_ok/);
  const bad = await app.request('POST', '/api/sources/instances', {
    source: 'XV4',
    origin: `${open.origin}/search?q=x`,
  });
  assert.equal(bad.status, 400);
  assert.match(String(bad.body?.error ?? ''), /not_booru_protocol/);
});
