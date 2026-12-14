import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { extractGallery } from '../../../src/server/platform/gallery-process.js';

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
