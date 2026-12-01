import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import zlib from 'node:zlib';
import { createHandler } from '../../../src/server/http.js';
import { listenFree } from '../_listen.js';
import { createCoverCache } from '../../../src/server/cover/cache.js';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';
import { createCoverRoutes } from '../../../src/server/cover/routes.js';

async function coverGet(base, workId) {
  const res = await fetch(`${base}/api/cover/${workId}`);
  const bytes = Buffer.from(await res.arrayBuffer());
  let decoded = false;
  let fullyDecodes = false;
  try {
    await sharp(bytes).metadata();
    decoded = true;
  } catch {
    decoded = false;
  }
  try {
    await sharp(bytes).stats();
    fullyDecodes = true;
  } catch {
    fullyDecodes = false;
  }
  return { status: res.status, bytes, decoded, fullyDecodes };
}

function crc32(buf) {
  let crc = ~0;
  for (const byte of buf) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (0xEDB88320 & -(crc & 1));
  }
  return (~crc) >>> 0;
}

function pngChunk(type, data) {
  const name = Buffer.from(type, 'ascii');
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([length, name, data, crc]);
}

// 容器与 IHDR 保持合法，只把 IDAT 解压后的扫描线过滤器改成非法值再重压：
// metadata() 仍能读到宽高，stats()/整像素解码必然失败。
function corruptIdat(png) {
  let offset = 8;
  const out = [png.subarray(0, 8)];
  while (offset < png.length) {
    const length = png.readUInt32BE(offset);
    const type = png.subarray(offset + 4, offset + 8).toString('ascii');
    const data = png.subarray(offset + 8, offset + 8 + length);
    if (type === 'IDAT') {
      const raw = zlib.inflateSync(data);
      raw[0] = 0xff;
      out.push(pngChunk('IDAT', zlib.deflateSync(raw)));
    } else {
      out.push(png.subarray(offset, offset + 12 + length));
    }
    offset += 12 + length;
  }
  return Buffer.concat(out);
}

test('884 普通封面缓存损坏后请求自动重建，未损坏时命中缓存不重复抓取', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-884-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }));
  const png = await sharp({ create: { width: 24, height: 24, channels: 3, background: '#ff0000' } }).png().toBuffer();
  let sourceFetches = 0;
  const cache = createCoverCache({ dataDir: dir });
  const generator = createCoverGenerator({
    cache,
    factsOf: (workId) => ({ workId, artistId: 7, pageKey: null, relPath: null, versions: [{ source: 'Y', sourcePid: String(workId), status: 'ok' }] }),
    priority: { pick: () => 'Y' },
    clients: () => ({ fetchPosts: async () => ({ ok: true, works: [{ fileUrl: 'http://example.test/cover' }] }) }),
    session: () => null,
    readBytes: () => { throw new Error('ENOENT'); },
    fetchRemote: async () => {
      sourceFetches += 1;
      return {
        ok: true,
        status: 200,
        errorKind: null,
        headers: { contentType: 'image/png' },
        body: png,
      };
    },
  });
  const server = http.createServer(createHandler({ routes: createCoverRoutes({ generator, cache, viewItemsOf: () => [] }), staticRoot: null }));
  const port = await listenFree(server);
  t.after(() => server.closeAllConnections() ?? server.close());
  const base = `http://127.0.0.1:${port}`;

  const first = await coverGet(base, 884);
  assert.equal(first.status, 200);
  assert.equal(first.decoded, true);
  assert.equal(sourceFetches, 1);
  const second = await coverGet(base, 884);
  assert.equal(second.decoded, true);
  assert.equal(sourceFetches, 1, '未损坏封面必须命中缓存');

  fs.writeFileSync(path.join(dir, 'cover', '884_single.bin'), Buffer.from('not-an-image'));
  const repaired = await coverGet(base, 884);
  assert.equal(repaired.status, 200);
  assert.equal(repaired.decoded, true, '损坏缓存后 GET 必须返回可解码封面');
  assert.equal(sourceFetches, 2, '损坏缓存只重建一次');
  const cached = await coverGet(base, 884);
  assert.equal(cached.decoded, true);
  assert.equal(sourceFetches, 2, '修复后继续命中缓存');
});

test('884 IDAT 损坏但元数据可解析：整像素解码识别并单次重建', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-884-idat-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }));
  const png = await sharp({ create: { width: 32, height: 32, channels: 3, background: '#00ff00' } }).png().toBuffer();
  let sourceFetches = 0;
  const cache = createCoverCache({ dataDir: dir });
  const generator = createCoverGenerator({
    cache,
    factsOf: (workId) => ({ workId, artistId: 8, pageKey: null, relPath: null, versions: [{ source: 'Y', sourcePid: String(workId), status: 'ok' }] }),
    priority: { pick: () => 'Y' },
    clients: () => ({ fetchPosts: async () => ({ ok: true, works: [{ fileUrl: 'http://example.test/cover' }] }) }),
    session: () => null,
    readBytes: () => { throw new Error('ENOENT'); },
    fetchRemote: async () => {
      sourceFetches += 1;
      return {
        ok: true,
        status: 200,
        errorKind: null,
        headers: { contentType: 'image/png' },
        body: png,
      };
    },
  });
  const server = http.createServer(createHandler({ routes: createCoverRoutes({ generator, cache, viewItemsOf: () => [] }), staticRoot: null }));
  const port = await listenFree(server);
  t.after(() => server.closeAllConnections() ?? server.close());
  const base = `http://127.0.0.1:${port}`;

  const first = await coverGet(base, 884);
  assert.equal(first.fullyDecodes, true);
  assert.equal(sourceFetches, 1);

  const corrupt = corruptIdat(png);
  const metadata = await sharp(corrupt).metadata();
  assert.equal(metadata.width, 32, '反例前提：容器与元数据仍可解析');
  await assert.rejects(sharp(corrupt).stats(), '反例前提：像素解码失败');
  fs.writeFileSync(path.join(dir, 'cover', '884_single.bin'), corrupt);

  const repaired = await coverGet(base, 884);
  assert.equal(repaired.status, 200);
  assert.equal(repaired.fullyDecodes, true, '坏像素缓存必须重建为可完整解码的封面');
  assert.equal(sourceFetches, 2, '损坏缓存只重建一次');

  const cached = await coverGet(base, 884);
  assert.equal(cached.fullyDecodes, true);
  assert.equal(sourceFetches, 2, '健康命中不重复抓取');
});
