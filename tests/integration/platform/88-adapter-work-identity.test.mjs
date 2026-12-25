// seq 88 / G-CAND-94（F-01）：实例验收必须消费真实适配器解析出的同一作品事实。
// 初次列表带 id、适配器响应丢 id 时不得通过；原图字节必须经正式下载的解码/落盘准入。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { createSharedServer, startMockHttp } from '../../helpers/server-contract.mjs';

const REAL_PNG = await sharp({
  create: { width: 1700, height: 770, channels: 3, background: { r: 255, g: 255, b: 255 } },
}).png().toBuffer();

const getApp = createSharedServer(before, after, { prefix: 'r275-88-work-id-' });

async function startBooru(t, over = {}) {
  const state = {
    image: REAL_PNG,
    imageType: 'image/png',
    dropAdaptedId: false,
    ...over,
  };
  const mock = await startMockHttp(t, (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname === '/data/1.jpg') {
      res.writeHead(200, { 'Content-Type': state.imageType }).end(state.image);
      return;
    }
    if (url.pathname === '/post.json') {
      if (url.searchParams.get('login') === 'invalid') {
        res.writeHead(403, { 'Content-Type': 'application/json' }).end('[]');
        return;
      }
      if (state.dropAdaptedId && url.searchParams.get('api_version') === '2') {
        res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({
          posts: [{ md5: 'a', file_url: `http://${req.headers.host}/data/1.jpg`, tags: 'artist:alice' }],
          tags: { artist: 'artist' },
        }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' })
        .end(JSON.stringify([{
          id: 1,
          md5: 'a',
          file_url: `http://${req.headers.host}/data/1.jpg`,
          tags: 'artist:alice',
        }]));
      return;
    }
    if (url.pathname === '/artist.json' || url.pathname === '/tag.json') {
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify([{ id: 1, name: 'alice' }]));
      return;
    }
    res.writeHead(404).end();
  });
  return mock.baseUrl;
}

test('88 适配器解析出的作品丢 id 不得通过验收（不得只看初次列表形状）', async (t) => {
  const app = getApp();
  const origin = await startBooru(t, { dropAdaptedId: true });
  const res = await app.request('POST', '/api/sources/instances', { source: 'XID', origin });
  assert.equal(res.status, 200);
  assert.equal(res.body.passed, false);
  assert.equal(res.body.failedStage, 'protocol_compat');
  assert.equal(res.body.adapter, null);
  const db = app.openDb({ readOnly: true });
  assert.equal(db.prepare("SELECT * FROM source_adapter WHERE source = 'XID'").get(), undefined);
  db.close();
});

test('88 只有 PNG 签名、不能完整解码的字节不得通过原图阶段', async (t) => {
  const app = getApp();
  const origin = await startBooru(t, {
    image: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    imageType: 'image/png',
  });
  const res = await app.request('POST', '/api/sources/instances', { source: 'XBAD', origin });
  assert.equal(res.status, 200);
  assert.equal(res.body.passed, false);
  assert.equal(res.body.failedStage, 'original_image');
  assert.equal(res.body.failed.at(-1).outcome, 'invalid_image_bytes');
  assert.equal(res.body.adapter, null);
  const db = app.openDb({ readOnly: true });
  assert.equal(db.prepare("SELECT * FROM source_adapter WHERE source = 'XBAD'").get(), undefined);
  db.close();
});

test('88 请求体附带伪造 verifyOriginal 选项不得绕过正式原图解码验收', async (t) => {
  const app = getApp();
  const origin = await startBooru(t, {
    image: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    imageType: 'image/png',
  });
  const res = await app.request('POST', '/api/sources/instances', {
    source: 'XBYP',
    origin,
    verifyOriginal: () => true,
    skipOriginalCheck: true,
  });
  assert.equal(res.status, 200);
  assert.equal(res.body.passed, false);
  assert.equal(res.body.failedStage, 'original_image');
  assert.equal(res.body.failed.at(-1).outcome, 'invalid_image_bytes');
  assert.equal(res.body.adapter, null);
});
