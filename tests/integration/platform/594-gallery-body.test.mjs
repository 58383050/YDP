import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { extractGallery, retireGalleryProxy } from '../../../src/server/platform/gallery-process.js';

test('594 binary bodies survive pipe boundaries, protocol-like bytes and empty responses', async context => {
  const bodies = [Buffer.alloc(524301, Buffer.from([0, 255, 13, 10, 110, 117, 108, 108, 10])), Buffer.alloc(0), Buffer.from('末尾')];
  const server = createServer((request, response) => response.end(bodies[Number(request.url.slice(1))]));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  context.after(() => { retireGalleryProxy(null); server.close(); });
  for (const [index, expected] of bodies.entries()) {
    const url = 'http://127.0.0.1:' + server.address().port + '/' + index;
    const [row] = await Array.fromAsync(extractGallery({ url, platform: 'P', proxy: null, binary: true,
      transport: true, timeoutMs: 15000 }));
    assert.ok(Buffer.isBuffer(row.body));
    assert.ok(row.body.equals(expected));
  }
});
