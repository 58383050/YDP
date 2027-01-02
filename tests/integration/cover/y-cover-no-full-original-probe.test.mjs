import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';
import sharp from 'sharp';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';
import { classifyPartialImage } from '../../../src/server/image/format.js';
import { createMoebooruClient } from '../../../src/server/platform/adapters/yandere.js';
import { httpGet } from '../../../src/server/platform/http-get.js';
import { listenFree } from '../_listen.js';

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  return Buffer.concat([len, body, crc]);
}

function makeStaticPngWithPadding(padBytes) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(64, 0);
  ihdr.writeUInt32BE(64, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const pad = padBytes > 0 ? pngChunk('tEXt', Buffer.alloc(padBytes, 0x41)) : Buffer.alloc(0);
  const idat = pngChunk('IDAT', Buffer.alloc(128, 0x78));
  const iend = pngChunk('IEND', Buffer.alloc(0));
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pad, idat, iend]);
}

function makeApngBytes() {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(64, 0);
  ihdr.writeUInt32BE(64, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const actl = Buffer.alloc(8);
  actl.writeUInt32BE(2, 0);
  actl.writeUInt32BE(0, 4);
  const idat = pngChunk('IDAT', Buffer.alloc(128, 0x78));
  const iend = pngChunk('IEND', Buffer.alloc(0));
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('acTL', actl), idat, iend]);
}

async function sampleJpeg() {
  return sharp({ create: { width: 32, height: 32, channels: 3, background: 'red' } }).jpeg().toBuffer();
}

test('T1-1 classifyPartialImage classifies PNG prefix by chunk order (IDAT vs acTL)', async () => {
  const largeStaticPng = await sharp({
    create: { width: 256, height: 256, channels: 3, background: { r: 20, g: 120, b: 220 } },
  }).png({ compressionLevel: 0 }).toBuffer();
  assert.ok(largeStaticPng.length > 65536, 'fixture PNG must exceed 64 KiB');
  assert.equal(await classifyPartialImage(largeStaticPng.subarray(0, 65536)), 'static');

  const apng = makeApngBytes();
  assert.equal(await classifyPartialImage(apng.subarray(0, 64)), 'animated');

  const hugeHeaderPng = makeStaticPngWithPadding(70 * 1024);
  assert.equal(await classifyPartialImage(hugeHeaderPng.subarray(0, 65536)), 'unknown');
});

test('T1-2 D metadata directly accepts static .jpg without original request and excludes animated works; Y skips motion check', async () => {
  const sample = await sampleJpeg();
  const requests = [];
  const worksById = {
    1: { sampleUrl: 'https://x/1-sample.jpg', fileUrl: 'https://x/1-orig.jpg', fileExt: 'jpg', tags: ['solo'] },
    2: { sampleUrl: 'https://x/2-sample.jpg', fileUrl: 'https://x/2-orig.png', fileExt: 'png', tags: ['animated_png'] },
    3: { sampleUrl: 'https://x/3-sample.jpg', fileUrl: 'https://x/3-orig.gif', fileExt: 'gif', tags: ['solo'] },
    4: { sampleUrl: 'https://x/4-sample.jpg', fileUrl: 'https://x/4-orig.zip', tags: ['ugoira'] },
    5: { sampleUrl: 'https://x/5-sample.jpg', fileUrl: 'https://x/5-orig.mp4', fileExt: 'mp4', tags: [] },
    6: { sampleUrl: 'https://x/6-sample.jpg', fileUrl: 'https://x/6-orig.jpg', illustType: 2, tags: [] },
  };
  const generator = createCoverGenerator({
    factsOf: (workId) => ({ workId, artistId: 1, versions: [{ source: 'D', sourcePid: String(workId) }] }),
    cache: { read: () => null, write() {} },
    priority: { pick: () => 'D' },
    clients: () => ({
      fetchPosts: async ({ tags }) => ({ ok: true, works: [worksById[Number(tags.slice(3))]] }),
    }),
    fetchRemote: async (url, { headers }) => {
      requests.push({ url, range: headers?.range ?? null });
      return { status: 200, headers: {}, body: sample };
    },
  });

  const staticResult = await generator.getCover({ workId: 1 });
  assert.equal(staticResult.ok, true);
  assert.deepEqual(staticResult.bytes, sample);
  assert.deepEqual(requests, [{ url: 'https://x/1-sample.jpg', range: null }], 'ordinary .jpg must not issue original request');

  requests.length = 0;
  for (const workId of [2, 3, 4, 5, 6]) {
    const res = await generator.getCover({ workId });
    assert.equal(res.ok, false, `work ${workId} must be excluded by metadata`);
    assert.equal(res.retryable, false, `work ${workId} exclusion must be non-retryable`);
  }
  assert.deepEqual(requests, [], 'metadata-excluded animated works must issue zero image requests');

  // Y skips motion check and delivers sample directly without probing original.
  const yRequests = [];
  const yGenerator = createCoverGenerator({
    factsOf: (workId) => ({ workId, artistId: 1, versions: [{ source: 'Y', sourcePid: String(workId) }] }),
    cache: { read: () => null, write() {} },
    priority: { pick: () => 'Y' },
    clients: () => ({
      fetchPosts: async ({ tags }) => ({ ok: true, works: [worksById[Number(tags.slice(3))]] }),
    }),
    fetchRemote: async (url, { headers }) => {
      yRequests.push({ url, range: headers?.range ?? null });
      return { status: 200, headers: {}, body: sample };
    },
  });
  const yResult = await yGenerator.getCover({ workId: 2 });
  assert.equal(yResult.ok, true);
  assert.deepEqual(yResult.bytes, sample);
  assert.deepEqual(yRequests, [{ url: 'https://x/2-sample.jpg', range: null }]);
});

test('T1-3 D PNG/APNG uses 64 KiB Range only and never falls back to full download when display exists; Y skips Range probe', async (t) => {
  const sample = await sampleJpeg();
  const largeStaticPng = await sharp({
    create: { width: 256, height: 256, channels: 3, background: { r: 80, g: 160, b: 90 } },
  }).png({ compressionLevel: 0 }).toBuffer();
  const apng = makeApngBytes();
  const hugeHeaderPng = makeStaticPngWithPadding(70 * 1024);
  const webp = await sharp({ create: { width: 64, height: 64, channels: 3, background: 'green' } }).webp().toBuffer();

  const cases = {
    10: { ext: 'png', body: largeStaticPng, mode: 'range206', expectOk: true },
    11: { ext: 'png', body: apng, mode: 'range206', expectOk: false },
    12: { ext: 'png', body: hugeHeaderPng, mode: 'range206', expectOk: true },
    13: { ext: 'png', body: largeStaticPng, mode: 'range416', expectOk: true },
    14: { ext: 'webp', body: webp, mode: 'range416', expectOk: true },
    15: { ext: 'png', body: largeStaticPng, mode: 'ignoreRange200', expectOk: true },
  };
  const originalHits = [];
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname === '/post.json') {
      const id = Number(url.searchParams.get('tags').slice(3));
      const c = cases[id];
      return res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify([{
        id,
        file_ext: c.ext,
        file_url: `${origin}/${id}/original.${c.ext}`,
        sample_url: `${origin}/${id}/sample.jpg`,
      }]));
    }
    const [, idStr, file] = url.pathname.split('/');
    const id = Number(idStr);
    const c = cases[id];
    if (file === 'sample.jpg') {
      return res.writeHead(200, { 'Content-Type': 'image/jpeg' }).end(sample);
    }
    originalHits.push({ id, range: req.headers.range ?? null });
    if (c.mode === 'range416' && req.headers.range) {
      return res.writeHead(416).end();
    }
    if (c.mode === 'range206' && req.headers.range) {
      const slice = c.body.subarray(0, 65536);
      return res.writeHead(206, {
        'Content-Type': c.ext === 'png' ? 'image/png' : 'image/webp',
        'Content-Length': slice.length,
      }).end(slice);
    }
    return res.writeHead(200, {
      'Content-Type': c.ext === 'png' ? 'image/png' : 'image/webp',
      'Content-Length': c.body.length,
    }).end(c.body);
  });
  const port = await listenFree(server);
  const origin = `http://127.0.0.1:${port}`;
  t.after(() => new Promise((resolve) => {
    server.close(resolve);
    server.closeAllConnections();
  }));

  const client = createMoebooruClient({ origin });
  const generator = createCoverGenerator({
    factsOf: (workId) => ({ workId, artistId: 1, versions: [{ source: 'D', sourcePid: String(workId) }] }),
    cache: { read: () => null, write() {} },
    priority: { pick: () => 'D' },
    clients: () => client,
    fetchRemote: httpGet,
  });

  for (const [idStr, c] of Object.entries(cases)) {
    const id = Number(idStr);
    originalHits.length = 0;
    const res = await generator.getCover({ workId: id });
    assert.equal(res.ok, c.expectOk, `case ${id} (${c.mode}) ok mismatch`);
    if (c.expectOk) assert.deepEqual(res.bytes, sample, `case ${id} must deliver sample`);
    else assert.equal(res.retryable, false, `case ${id} APNG must be non-retryable`);
    assert.ok(originalHits.length <= 1, `case ${id} (${c.mode}) must never retry full download (got ${JSON.stringify(originalHits)})`);
    assert.ok(
      originalHits.every((hit) => hit.range === 'bytes=0-65535'),
      `case ${id} (${c.mode}) must only send 64 KiB Range probe, never full download: ${JSON.stringify(originalHits)}`,
    );
  }

  // Y skips original PNG Range probe entirely when sample exists.
  const yGenerator = createCoverGenerator({
    factsOf: (workId) => ({ workId, artistId: 1, versions: [{ source: 'Y', sourcePid: String(workId) }] }),
    cache: { read: () => null, write() {} },
    priority: { pick: () => 'Y' },
    clients: () => client,
    fetchRemote: httpGet,
  });
  originalHits.length = 0;
  const yRes = await yGenerator.getCover({ workId: 10 });
  assert.equal(yRes.ok, true);
  assert.deepEqual(yRes.bytes, sample);
  assert.deepEqual(originalHits, []);
});
