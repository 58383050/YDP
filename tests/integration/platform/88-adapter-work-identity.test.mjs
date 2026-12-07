// seq 88 / G-CAND-94（F-01）：实例验收必须消费真实适配器解析出的同一作品事实。
// 初次列表带 id、适配器响应丢 id 时不得通过；原图字节必须经正式下载的解码/落盘准入。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { listenFree } from '../_listen.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const REAL_PNG = await sharp({
  create: { width: 1700, height: 770, channels: 3, background: { r: 255, g: 255, b: 255 } },
}).png().toBuffer();

async function startBooru(t, over = {}) {
  const state = {
    image: REAL_PNG,
    imageType: 'image/png',
    dropAdaptedId: false,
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
    if (url.pathname === '/artist.json') {
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify([{ id: 1, name: 'alice' }]));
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

test('88 适配器解析出的作品丢 id 不得通过验收（不得只看初次列表形状）', async (t) => {
  const origin = await startBooru(t, { dropAdaptedId: true });
  const { registry } = registryIn(t);
  const result = await registry.runVerification('X', origin);
  assert.equal(result.passed, false);
  assert.equal(result.failedStage, 'protocol_compat');
  assert.equal(registry.getState('X'), undefined);
});

test('88 只有 PNG 签名、不能完整解码的字节不得通过原图阶段', async (t) => {
  const origin = await startBooru(t, {
    image: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    imageType: 'image/png',
  });
  const { registry } = registryIn(t);
  const result = await registry.runVerification('X', origin);
  assert.equal(result.passed, false);
  assert.equal(result.failedStage, 'original_image');
  assert.equal(result.failed.at(-1).outcome, 'invalid_image_bytes');
  assert.equal(registry.getState('X'), undefined);
});

test('88 验收工厂不再保留无调用方的 verifyOriginal 注入项', () => {
  const source = fs.readFileSync(
    path.join(ROOT, 'src/server/platform/adapters/registry.js'),
    'utf8',
  );
  assert.equal(source.includes('verifyOriginal'), false);
});
