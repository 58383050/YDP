import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { retireGalleryProxy } from '../../../src/server/platform/gallery-process.js';
import { httpGet } from '../../../src/server/platform/http-get.js';

for (const [platform, interval] of [['D', 800], ['G', 300], ['R34', 1000]]) {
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
      retireGalleryProxy(undefined);
      server.closeAllConnections();
      server.close();
    });
    const origin = 'http://127.0.0.1:' + server.address().port;
    const starts = [];
    const finished = new Set();
    const recorder = {
      attempt: () => starts.push(Date.now()),
      done(token, response) { if (response?.status === 200) finished.add(token); },
    };
    const requests = Array.from({ length: 4 }, (_, index) => httpGet(origin + '/' + index, {
      gallerySource: platform, egress: { kind: 'direct', source: platform, recorder },
      timeoutMs: 12000, headers: { 'x-test': String(index) },
    }));
    const replies = await Promise.all(requests);
    assert.ok(replies.every(response => response.status === 200));
    const gaps = times.slice(1).map((time, index) => Math.round(time - times[index]));
    context.diagnostic(platform + ' loopback gaps in ms ' + JSON.stringify(gaps));
    assert.equal(gaps.length, 3);
    assert.ok(gaps.every(gap => gap >= interval - 20));
    const observed = starts.slice(1).map((time, index) => time - starts[index]);
    context.diagnostic(platform + ' observed gaps in ms ' + JSON.stringify(observed));
    assert.equal(starts.length, 4);
    assert.equal(finished.size, 4);
    assert.ok(observed.every(gap => gap >= interval));
  });
}
