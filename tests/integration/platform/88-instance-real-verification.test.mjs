// seq 88 / G-CAND-94：实例验收必须走真实适配器协议与正式下载字节/落盘验证；
// 图片端点返回 text/plain、画师端点不可解析都不得把实例置为 active。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { createSharedServer, startMockHttp } from '../../helpers/server-contract.mjs';

const REAL_PNG = await sharp({
  create: { width: 1700, height: 770, channels: 3, background: { r: 255, g: 255, b: 255 } },
}).png().toBuffer();

const getApp = createSharedServer(before, after, { prefix: 'r275-88-real-verify-' });

async function startBooru(t, over = {}) {
  const state = {
    image: REAL_PNG,
    imageType: 'image/png',
    artistBody: JSON.stringify([{ id: 1, name: 'alice' }]),
    artistType: 'application/json',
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
      res.writeHead(200, { 'Content-Type': 'application/json' })
        .end(JSON.stringify([{
          id: 1,
          md5: 'a',
          file_url: `http://${req.headers.host}/data/1.jpg`,
          tags: 'artist:alice',
        }]));
      return;
    }
    if (url.pathname === '/artist.json') {
      res.writeHead(200, { 'Content-Type': state.artistType }).end(state.artistBody);
      return;
    }
    if (url.pathname === '/tag.json') {
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify([{ id: 1, name: 'alice' }]));
      return;
    }
    res.writeHead(404).end();
  });
  return mock.baseUrl;
}

test('88 真实适配器协议与可解码原图都通过后才 active', async (t) => {
  const app = getApp();
  const origin = await startBooru(t);
  const res = await app.request('POST', '/api/sources/instances', { source: 'X1', origin });
  assert.equal(res.status, 200);
  assert.equal(res.body.passed, true);
  assert.equal(res.body.failedStage, null);
  assert.equal(res.body.adapter?.state, 'active');
});

test('88 原图端点返回 text/plain 不得通过原图阶段', async (t) => {
  const app = getApp();
  const origin = await startBooru(t, { image: Buffer.from('not an image'), imageType: 'text/plain' });
  const res = await app.request('POST', '/api/sources/instances', { source: 'X2', origin });
  assert.equal(res.status, 200);
  assert.equal(res.body.passed, false);
  assert.equal(res.body.failedStage, 'original_image');
  assert.equal(res.body.failed.at(-1).outcome, 'invalid_image_bytes');
  assert.equal(res.body.adapter, null);
  const list = await app.request('GET', '/api/sources');
  assert.equal(list.body.sources.find((s) => s.source === 'X2'), undefined);
});

test('88 画师端点不可解析正文不得通过全流程阶段', async (t) => {
  const app = getApp();
  const origin = await startBooru(t, { artistBody: 'not json', artistType: 'text/plain' });
  const res = await app.request('POST', '/api/sources/instances', { source: 'X3', origin });
  assert.equal(res.status, 200);
  assert.equal(res.body.passed, false);
  assert.equal(res.body.failedStage, 'full_pipeline');
  assert.equal(res.body.adapter, null);
  const list = await app.request('GET', '/api/sources');
  assert.equal(list.body.sources.find((s) => s.source === 'X3'), undefined);
});
