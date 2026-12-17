import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { httpGet, retirePortAgent } from '../../../src/server/platform/http-get.js';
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

test('821 independent R34 workers share request spacing and stop on Retry-After', async context => {
  const arrivals = [];
  const server = createServer((request, response) => {
    arrivals.push(performance.now());
    if (arrivals.length === 2) response.writeHead(429, { 'Retry-After': '30' });
    response.end('fixture');
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  context.after(() => { server.closeAllConnections(); server.close(); });
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const get = () => galleryResponse('R34', url, {
    timeoutMs: 10000, proxy: null, auth: { 'api-key': 'fixture', 'user-id': '42' },
  });
  const results = await Promise.allSettled([get(), get(), get()]);
  assert.equal(arrivals.length, 2);
  assert.ok(arrivals[1] - arrivals[0] >= 950);
  assert.deepEqual(results.filter(row => row.status === 'fulfilled').map(row => row.value.status).sort(), [200, 429]);
  assert.equal(results.find(row => row.status === 'rejected').reason.outcome, 'http_429');
  const attempts = [];
  const recorder = { attempt: port => attempts.push(port), done() {} };
  const blocked = await httpGet(url, { gallerySource: 'R34', egress: { kind: 'direct', recorder }, binary: true });
  assert.deepEqual(attempts, []);
  assert.equal(blocked.errorKind, 'http_429');
  assert.ok(Number(blocked.headers.retryAfter) > 0);
  assert.equal(arrivals.length, 2);
});
