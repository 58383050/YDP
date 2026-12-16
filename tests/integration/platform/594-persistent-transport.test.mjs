import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { retirePortAgent } from '../../../src/server/platform/http-get.js';
import { galleryResponse } from '../../../src/server/platform/gallery-process.js';

test('594 non-P and binary transports reuse connections without leaking cookies', async context => {
  const server = createServer((request, response) => {
    response.setHeader('Set-Cookie', 'leak=bad; Path=/');
    response.end(JSON.stringify([request.socket.remotePort, request.headers.cookie]));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  context.after(() => { server.closeAllConnections(); server.close(); });
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const seen = new Set();
  for (const platform of ['Y', 'D', 'P']) {
    const read = async () => JSON.parse(await (await galleryResponse(platform, url, { binary: true, timeoutMs: 10000 })).text());
    const first = await read();
    assert.deepEqual(await read(), first);
    assert.equal(seen.has(first[0]), false);
    seen.add(first[0]);
  }
});

test('594 P reuses a connection, isolates credentials and recovers after timeout', async context => {
  const server = createServer((request, response) => {
    if (request.url === '/stall') return;
    response.setHeader('Set-Cookie', 'leak=bad; Path=/');
    response.end(JSON.stringify([request.socket.remotePort, request.headers.cookie]));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  context.after(() => { server.closeAllConnections(); server.close(); });
  async function get(cookie, path = '/', timeoutMs = 5000) {
    const url = `http://127.0.0.1:${server.address().port}${path}`;
    const result = await galleryResponse('P', url, { headers: { cookie }, timeoutMs });
    return JSON.parse(await result.text());
  }
  const first = await get('user=1');
  assert.deepEqual(await get('user=1', '/next'), first);
  const other = await get('user=2');
  assert.notEqual(other[0], first[0]);
  assert.equal(other[1], 'user=2');
  await assert.rejects(get('user=1', '/stall', 100), { outcome: 'timeout' });
  assert.notEqual((await get('user=1'))[0], first[0]);
});

test('594 changing proxy node retires the old Python connection', async context => {
  const server = createServer((request, response) => response.end(String(request.socket.remotePort)));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  context.after(() => { server.closeAllConnections(); server.close(); });
  const port = server.address().port;
  const options = { proxy: 'http://127.0.0.1:' + port, timeoutMs: 10000 };
  const get = async () => (await galleryResponse('P', 'http://example.invalid/ajax/', options)).text();
  const original = await get();
  assert.equal(await get(), original);
  retirePortAgent(port);
  assert.notEqual(await get(), original);
});
