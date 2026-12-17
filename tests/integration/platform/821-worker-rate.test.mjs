import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { galleryResponse, retireGalleryProxy } from '../../../src/server/platform/gallery-process.js';

for (const [platform, interval] of [['G', 300], ['R34', 1000]]) {
  test('821 ' + platform + ' separate workers share the start clock before any response', async context => {
    const times = [];
    const held = [];
    const server = createServer((request, response) => {
      times.push(performance.now());
      held.push(response);
      if (held.length === 4) for (const item of held) item.end('ok');
    });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    context.after(() => {
      retireGalleryProxy(null);
      server.closeAllConnections();
      server.close();
    });
    const origin = 'http://127.0.0.1:' + server.address().port;
    const requests = Array.from({ length: 4 }, (_, index) => galleryResponse(platform, origin + '/' + index, {
      proxy: null, timeoutMs: 12000, headers: { 'x-test': String(index) },
    }));
    const replies = await Promise.all(requests);
    assert.ok(replies.every(response => response.status === 200));
    const gaps = times.slice(1).map((time, index) => Math.round(time - times[index]));
    context.diagnostic(platform + ' loopback gaps in ms ' + JSON.stringify(gaps));
    assert.equal(gaps.length, 3);
    assert.ok(gaps.every(gap => gap >= interval - 20));
  });
}
