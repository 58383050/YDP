// seq 88 / G-CAND-94：实例验收必须走真实适配器协议与正式下载字节/落盘验证；
// 图片端点返回 text/plain、画师端点不可解析都不得把实例置为 active。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import sharp from 'sharp';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { listenFree } from '../_listen.js';

const REAL_PNG = await sharp({
  create: { width: 1700, height: 770, channels: 3, background: { r: 255, g: 255, b: 255 } },
}).png().toBuffer();

async function startBooru(t, over = {}) {
  const state = {
    image: REAL_PNG,
    imageType: 'image/png',
    artistBody: JSON.stringify([{ id: 1, name: 'alice' }]),
    artistType: 'application/json',
    ...over,
  };
  const server = http.createServer((req, res) => {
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
  const port = await listenFree(server);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  return `http://127.0.0.1:${port}`;
}

function registryIn(t) {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());
  return { db, registry: createAdapterRegistry(db) };
}

test('88 真实适配器协议与可解码原图都通过后才 active', async (t) => {
  const origin = await startBooru(t);
  const { registry } = registryIn(t);
  const result = await registry.runVerification('X', origin);
  assert.equal(result.passed, true);
  assert.equal(result.failedStage, null);
  assert.equal(registry.getState('X').state, 'active');
});

test('88 原图端点返回 text/plain 不得通过原图阶段', async (t) => {
  const origin = await startBooru(t, { image: Buffer.from('not an image'), imageType: 'text/plain' });
  const { registry } = registryIn(t);
  const result = await registry.runVerification('X', origin);
  assert.equal(result.passed, false);
  assert.equal(result.failedStage, 'original_image');
  assert.equal(result.failed.at(-1).outcome, 'invalid_image_bytes');
  assert.equal(registry.getState('X'), undefined);
});

test('88 画师端点不可解析正文不得通过全流程阶段', async (t) => {
  const origin = await startBooru(t, { artistBody: 'not json', artistType: 'text/plain' });
  const { registry } = registryIn(t);
  const result = await registry.runVerification('X', origin);
  assert.equal(result.passed, false);
  assert.equal(result.failedStage, 'full_pipeline');
  assert.equal(registry.getState('X'), undefined);
});
