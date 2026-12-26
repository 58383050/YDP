import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { listenFree } from '../_listen.js';
import { fakeProxyLine } from '../platform/_fixture.js';
import { setupCrawl } from '../../unit/crawl/_crawl-fixture.js';
import { createPortObserver } from '../../../src/server/crawl/port-observer.js';
import { retirePortAgent } from '../../../src/server/platform/http-get.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createDanbooruClient } from '../../../src/server/platform/adapters/danbooru.js';
import { createMoebooruClient } from '../../../src/server/platform/adapters/yandere.js';

for (const [source, client] of [['D', createDanbooruClient], ['Y', createMoebooruClient]]) {
  test('236 ' + source + ' catalog reports each in-flight page and real HTTP result', async t => {
    const { repository, clock } = setupCrawl(t);
    const { port } = await fakeProxyLine(t, { loopbackOnly: true });
    const observe = createPortObserver({ repository, clock });
    const snapshot = () => {
      const row = observe.portsView().other.find(item => item.port === port);
      return { inflight: row?.inflight ?? 0, ok: row?.run?.ok ?? 0, rateLimited: row?.run?.['429'] ?? 0 };
    };
    const during = [];
    const server = http.createServer((req, res) => {
      during.push(snapshot());
      if (during.length === 1) res.end(JSON.stringify(Array.from({ length: 20 }, (_, i) => ({ id: 21 - i }))));
      else res.writeHead(429).end();
    });
    const origin = 'http://127.0.0.1:' + await listenFree(server);
    t.after(() => {
      retirePortAgent(port);
      server.closeAllConnections?.();
      server.close();
    });
    const fetcher = createRecordFetcher({
      clients: () => client({ origin }),
      auxiliaryEgressOf: () => ({ kind: 'port', port }),
      observe,
    });
    await assert.rejects(fetcher.fetchAccountRecords(source, 'name'), /posts_failed:http_429/);
    assert.deepEqual(during, [
      { inflight: 1, ok: 0, rateLimited: 0 },
      { inflight: 1, ok: 1, rateLimited: 0 },
    ]);
    assert.deepEqual(snapshot(), { inflight: 0, ok: 1, rateLimited: 1 });
  });
}

test('236 catalogEgress attaches onProgress only when an explicit egress route exists', async () => {
  const seen = [];
  const clients = () => ({
    async fetchPosts({ egress }) {
      seen.push(egress);
      return { ok: true, works: [] };
    },
  });
  const onProgress = () => {};
  const withoutRoute = createRecordFetcher({ clients });
  await withoutRoute.fetchAccountRecords('Y', 'artist', undefined, { onProgress });
  const withRoute = createRecordFetcher({ clients, auxiliaryEgressOf: () => ({ kind: 'port', port: 8377 }) });
  await withRoute.fetchAccountRecords('Y', 'artist', undefined, { onProgress });
  assert.equal(seen[0], undefined);
  assert.deepEqual(seen[1], { kind: 'port', port: 8377, onProgress });
});
