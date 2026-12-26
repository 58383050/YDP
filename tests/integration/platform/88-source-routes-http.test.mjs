// seq 88 HTTP 入口：POST /api/sources/instances 是实例登记的唯一用户面；
// 本文件经真实服务进程从 HTTP 侧回归 G 固定域拒绝、验收通过后的 active 回执与 GET /api/sources。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { createSharedServer, startMockHttp } from '../../helpers/server-contract.mjs';

const PNG = await sharp({
  create: { width: 1700, height: 770, channels: 3, background: { r: 255, g: 255, b: 255 } },
}).png().toBuffer();

const getApp = createSharedServer(before, after, { prefix: 'r275-88-src-routes-' });

async function startBooru(t) {
  const mock = await startMockHttp(t, (req, res) => {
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
  return mock.baseUrl;
}

test('88 HTTP POST /api/sources/instances 拒绝 G 改写固定目标域', async (t) => {
  const app = getApp();
  const origin = await startBooru(t);
  const dbBefore = app.openDb({ readOnly: true });
  const beforeRow = dbBefore.prepare("SELECT * FROM source_adapter WHERE source = 'G'").get();
  dbBefore.close();
  const res = await app.request('POST', '/api/sources/instances', { source: 'G', origin });
  assert.equal(res.status, 400);
  assert.equal(res.body.error, 'fixed_source_origin');
  const dbAfter = app.openDb({ readOnly: true });
  assert.deepEqual(dbAfter.prepare("SELECT * FROM source_adapter WHERE source = 'G'").get(), beforeRow);
  dbAfter.close();
});

test('88 HTTP POST /api/sources/instances 验收通过后回执 active 适配器', async (t) => {
  const app = getApp();
  const origin = await startBooru(t);
  const res = await app.request('POST', '/api/sources/instances', { source: 'X', origin });
  assert.equal(res.status, 200);
  assert.equal(res.body.passed, true);
  assert.deepEqual(res.body.adapter, { source: 'X', state: 'active', targetDomain: origin });
  const listed = await app.request('GET', '/api/sources');
  assert.equal(listed.status, 200);
  assert.deepEqual(listed.body.sources.find((row) => row.source === 'X'), {
    source: 'X', state: 'active', targetDomain: origin,
  });
});
