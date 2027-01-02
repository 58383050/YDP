import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import sharp from 'sharp';
import { createCoverFetcher } from '../../../src/server/cover/fetcher.js';
import { createHdFetcher } from '../../../src/server/preview/hd.js';

async function makeJpeg() {
  return sharp({
    create: { width: 16, height: 16, channels: 3, background: { r: 30, g: 140, b: 210 } },
  }).jpeg().toBuffer();
}

function startRedirectServer(jpeg) {
  const server = http.createServer((req, res) => {
    if (req.url === '/xrpc/com.atproto.sync.getBlob?cid=ok') {
      res.writeHead(307, { Location: '/r2-storage/blob-ok.jpg' });
      res.end();
      return;
    }
    if (req.url === '/r2-storage/blob-ok.jpg') {
      res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Content-Length': jpeg.byteLength });
      res.end(jpeg);
      return;
    }
    if (req.url === '/xrpc/com.atproto.sync.getBlob?cid=html') {
      res.writeHead(307, { Location: '/login' });
      res.end();
      return;
    }
    if (req.url === '/login') {
      const html = Buffer.from('<!doctype html><html><body>login</body></html>');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': html.byteLength });
      res.end(html);
      return;
    }
    res.writeHead(404);
    res.end();
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({
        baseUrl: `http://127.0.0.1:${port}`,
        close: () => new Promise((done) => server.close(done)),
      });
    });
  });
}

test('cover fetcher accepts 307-redirected image blobs (Bluesky PDS -> R2)', async () => {
  const jpeg = await makeJpeg();
  const srv = await startRedirectServer(jpeg);
  try {
    const blobUrl = `${srv.baseUrl}/xrpc/com.atproto.sync.getBlob?cid=ok`;
    const clients = () => ({
      origin: srv.baseUrl,
      fetchPosts: async () => ({
        ok: true,
        outcome: 'ok',
        works: [{ sourcePid: 'u~p!1', fileUrl: blobUrl, extension: 'jpeg' }],
      }),
    });
    const priority = { pick: (_, valid) => (valid('BLUESKY') ? 'BLUESKY' : null) };
    const facts = {
      workId: 410103,
      artistId: 1,
      pageKey: null,
      relPath: null,
      versions: [{ source: 'BLUESKY', sourcePid: 'u~p!1', status: 'available' }],
    };

    const coverFetcher = createCoverFetcher({
      priority,
      clients,
      session: () => null,
      readBytes: async () => null,
    });
    const cover = await coverFetcher.fetchCover(facts, 'visible');
    assert.equal(cover.ok, true, `expected cover ok, got ${JSON.stringify(cover)}`);
    assert.equal(cover.contentType, 'image/jpeg');
    assert.ok(cover.bytes.byteLength > 0);
  } finally {
    await srv.close();
  }
});

test('HD preview fetcher accepts 307-redirected image blobs (Bluesky PDS -> R2)', async () => {
  const jpeg = await makeJpeg();
  const srv = await startRedirectServer(jpeg);
  try {
    const blobUrl = `${srv.baseUrl}/xrpc/com.atproto.sync.getBlob?cid=ok`;
    const clients = () => ({
      origin: srv.baseUrl,
      fetchPosts: async () => ({
        ok: true,
        outcome: 'ok',
        works: [{ sourcePid: 'u~p!1', fileUrl: blobUrl, extension: 'jpeg' }],
      }),
    });
    const priority = { pick: (_, valid) => (valid('BLUESKY') ? 'BLUESKY' : null) };
    const facts = {
      workId: 410103,
      artistId: 1,
      pageKey: null,
      relPath: null,
      versions: [{ source: 'BLUESKY', sourcePid: 'u~p!1', status: 'available' }],
    };

    const hdFetcher = createHdFetcher({
      factsOf: () => facts,
      priority,
      clients,
      session: () => null,
      readBytes: async () => null,
    });
    const hd = await hdFetcher.fetchPreview({ workId: 410103, pageKey: null });
    assert.equal(hd.ok, true, `expected hd ok, got ${JSON.stringify(hd)}`);
    assert.equal(hd.contentType, 'image/jpeg');
    assert.ok(hd.body.byteLength > 0);
  } finally {
    await srv.close();
  }
});

test('cover and HD preview still reject 307 redirects that land on non-image HTML', async () => {
  const jpeg = await makeJpeg();
  const srv = await startRedirectServer(jpeg);
  try {
    const htmlUrl = `${srv.baseUrl}/xrpc/com.atproto.sync.getBlob?cid=html`;
    const clients = () => ({
      origin: srv.baseUrl,
      fetchPosts: async () => ({
        ok: true,
        outcome: 'ok',
        works: [{ sourcePid: 'u~p!2', fileUrl: htmlUrl, extension: 'jpeg' }],
      }),
    });
    const priority = { pick: (_, valid) => (valid('BLUESKY') ? 'BLUESKY' : null) };
    const facts = {
      workId: 410104,
      artistId: 1,
      pageKey: null,
      relPath: null,
      versions: [{ source: 'BLUESKY', sourcePid: 'u~p!2', status: 'available' }],
    };

    const coverFetcher = createCoverFetcher({
      priority,
      clients,
      session: () => null,
      readBytes: async () => null,
    });
    const cover = await coverFetcher.fetchCover(facts, 'visible');
    assert.equal(cover.ok, false);

    const hdFetcher = createHdFetcher({
      factsOf: () => facts,
      priority,
      clients,
      session: () => null,
      readBytes: async () => null,
    });
    const hd = await hdFetcher.fetchPreview({ workId: 410104, pageKey: null });
    assert.equal(hd.ok, false);
  } finally {
    await srv.close();
  }
});
