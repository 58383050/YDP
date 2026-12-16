import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { extractGallery } from '../../../src/server/platform/gallery-process.js';

test('594 gallery transport keeps login cookies, binary bytes and response identity', async context => {
  const server = createServer((request, response) => {
    assert.equal(request.headers.cookie, 'PHPSESSID=example');
    response.writeHead(200, { 'Content-Type': 'image/png', 'Set-Cookie': 'user_id=77; Path=/' });
    response.end(Buffer.from([0, 255, 128, 64]));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  context.after(() => server.close());
  const url = `http://127.0.0.1:${server.address().port}/image`;
  const { galleryResponse } = await import('../../../src/server/platform/gallery-process.js');
  const result = await galleryResponse('P', url, { headers: { cookie: 'PHPSESSID=example' },
    timeoutMs: 5000, binary: true, includeSessionAccountUid: true });
  assert.equal(result.url, url);
  assert.equal(result.headers.get('content-type'), 'image/png');
  assert.equal(result.sessionAccountUid, '77');
  assert.deepEqual([...new Uint8Array(await result.arrayBuffer())], [0, 255, 128, 64]);
});

const python = process.env.R275_PYTHON || 'python';
const installed = spawnSync(python, ['-B', '-c', 'import gallery_dl'], { windowsHide: true }).status === 0;

test('594 gallery-dl real extractor against a loopback Moebooru response', {
  skip: installed ? false : 'gallery-dl missing', timeout: 15000,
}, async context => {
  const server = createServer((request, response) => {
    const url = new URL(request.url, 'http://localhost');
    assert.equal(url.pathname, '/post.json');
    assert.equal(url.searchParams.get('tags'), 'cat');
    response.setHeader('Content-Type', 'application/json');
    response.end(JSON.stringify([{ id: 71, created_at: 1234567, tags: 'cat', file_url: '/full/71.jpg' }]));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  context.after(() => server.close());
  const origin = 'http://127.0.0.1:' + server.address().port;
  const rows = await Array.fromAsync(extractGallery({ url: 'moebooru:' + origin + '/post?tags=cat' }));
  assert.equal(rows.length, 1);
  assert.equal(rows[0].file_url, origin + '/full/71.jpg');
});

test('594 absent interpreter cannot be counted as empty success', async context => {
  const prior = process.env.R275_PYTHON;
  context.after(() => {
    if (prior === undefined) delete process.env.R275_PYTHON;
    else process.env.R275_PYTHON = prior;
  });
  process.env.R275_PYTHON = 'r275-nonexistent-python';
  await assert.rejects(Array.fromAsync(extractGallery({ url: 'https://yande.re/post?tags=cat' })),
    { message: 'gallery_unavailable' });
});

test('594 actual single-post catalog returns 429 Retry-After without internal retries', {timeout:10000}, async t => {
  let hits = 0;
  const server = createServer((_,res) => {
    hits++;
    res.writeHead(429,{'retry-after':'37'}).end();
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>{ server.closeAllConnections(); server.close(); });
  const url = 'moebooru:http://127.0.0.1:'+server.address().port+'/post?tags=id%3A7';
  await assert.rejects(Array.fromAsync(extractGallery({url,range:'1'})),{outcome:'http_429',retryAfter:'37'});
  assert.equal(hits,1);
});
