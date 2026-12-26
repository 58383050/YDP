import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import zlib from 'node:zlib';
import { startServer, startMockHttp } from '../../helpers/server-contract.mjs';

async function coverGet(srv, workId) {
  const res = await srv.request('GET', `/api/cover/${workId}`);
  const bytes = res.buffer;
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

async function setupCoverEnv(t, png, prefix) {
  let sampleFetches = 0;
  let origin = '';
  const mock = await startMockHttp(t, (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.searchParams.get('login') === 'invalid') {
      res.writeHead(403).end();
      return;
    }
    if (url.pathname === '/artist.json') {
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify([{ id: 7, name: 'a' }]));
      return;
    }
    if (url.pathname === '/tag.json') {
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify([{ id: 1, name: 'tag' }]));
      return;
    }
    if (url.pathname === '/post.json') {
      const tags = url.searchParams.get('tags') ?? '';
      const id = tags === 'id:884' ? 884 : 9;
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify([{
        id,
        md5: `m${id}`,
        width: 32,
        height: 32,
        tags: 'a',
        preview_url: `${origin}/z/sample.png`,
        sample_url: `${origin}/z/sample.png`,
        file_url: `${origin}/z/original.png`,
      }]));
      return;
    }
    if (url.pathname === '/z/sample.png') {
      sampleFetches += 1;
      res.writeHead(200, { 'content-type': 'image/png' }).end(png);
      return;
    }
    if (url.pathname === '/z/original.png') {
      res.writeHead(200, { 'content-type': 'image/png' }).end(png);
      return;
    }
    res.writeHead(404).end();
  });
  origin = mock.baseUrl;

  const srv = await startServer(t, { prefix });
  const reg = await srv.request('POST', '/api/sources/instances', { source: 'Z', origin });
  assert.equal(reg.status, 200);
  assert.equal(reg.body.passed, true);

  const db = srv.openDb();
  const artistId = Number(db.prepare("INSERT INTO artist (source_names, status) VALUES ('{}', 'confirmed')").run().lastInsertRowid);
  const nameId = Number(db.prepare("INSERT INTO artist_name (artist_id, name, kind, source, is_falsified) VALUES (?, 'a', 'current', 'z', 0)").run(artistId).lastInsertRowid);
  db.prepare('UPDATE artist SET source_names = ? WHERE id = ?').run(JSON.stringify({ z: nameId }), artistId);
  const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (1)').run().lastInsertRowid);
  const roundId = Number(db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at, ended_at) VALUES ('b-884', 'incremental', 'closed', 1, 2)").run().lastInsertRowid);
  db.prepare("INSERT INTO work_source (work_id, source, source_pid, status) VALUES (?, 'Z', '884', 'available')").run(workId);
  db.prepare('INSERT INTO work_version (work_id, source, source_pid, page_key, created_at) VALUES (?, ?, ?, NULL, 1)').run(workId, 'Z', '884');
  db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, settlement, released_at) VALUES (?, 'Z', ?, ?, 'released', 1, 'settled', 2)").run(roundId, workId, artistId);
  db.close();
  sampleFetches = 0;

  return {
    srv,
    workId,
    coverBinPath: path.join(srv.dataDir, 'cover', `${workId}_single.bin`),
    getSampleFetches: () => sampleFetches,
  };
}

test('884 普通封面缓存损坏后请求自动重建，未损坏时命中缓存不重复抓取', async (t) => {
  const png = await sharp({ create: { width: 24, height: 24, channels: 3, background: '#ff0000' } }).png().toBuffer();
  const env = await setupCoverEnv(t, png, 'r275-b12-884-');

  const first = await coverGet(env.srv, env.workId);
  assert.equal(first.status, 200);
  assert.equal(first.decoded, true);
  assert.equal(env.getSampleFetches(), 1);
  const second = await coverGet(env.srv, env.workId);
  assert.equal(second.decoded, true);
  assert.equal(env.getSampleFetches(), 1, '未损坏封面必须命中缓存');

  fs.writeFileSync(env.coverBinPath, Buffer.from('not-an-image'));
  const repaired = await coverGet(env.srv, env.workId);
  assert.equal(repaired.status, 200);
  assert.equal(repaired.decoded, true, '损坏缓存后 GET 必须返回可解码封面');
  assert.equal(env.getSampleFetches(), 2, '损坏缓存只重建一次');
  const cached = await coverGet(env.srv, env.workId);
  assert.equal(cached.decoded, true);
  assert.equal(env.getSampleFetches(), 2, '修复后继续命中缓存');
});

test('884 IDAT 损坏但元数据可解析：整像素解码识别并单次重建', async (t) => {
  const png = await sharp({ create: { width: 32, height: 32, channels: 3, background: '#00ff00' } }).png().toBuffer();
  const env = await setupCoverEnv(t, png, 'r275-b12-884-idat-');

  const first = await coverGet(env.srv, env.workId);
  assert.equal(first.fullyDecodes, true);
  assert.equal(env.getSampleFetches(), 1);

  const corrupt = corruptIdat(png);
  const metadata = await sharp(corrupt).metadata();
  assert.equal(metadata.width, 32, '反例前提：容器与元数据仍可解析');
  await assert.rejects(sharp(corrupt).stats(), '反例前提：像素解码失败');
  fs.writeFileSync(env.coverBinPath, corrupt);

  const repaired = await coverGet(env.srv, env.workId);
  assert.equal(repaired.status, 200);
  assert.equal(repaired.fullyDecodes, true, '坏像素缓存必须重建为可完整解码的封面');
  assert.equal(env.getSampleFetches(), 2, '损坏缓存只重建一次');

  const cached = await coverGet(env.srv, env.workId);
  assert.equal(cached.fullyDecodes, true);
  assert.equal(env.getSampleFetches(), 2, '健康命中不重复抓取');
});
