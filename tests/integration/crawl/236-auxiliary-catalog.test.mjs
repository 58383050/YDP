import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { listenFree } from '../_listen.js';
import { fakeProxyLine } from '../platform/_fixture.js';
import { setupCrawl } from '../../unit/crawl/_crawl-fixture.js';
import { createPortObserver } from '../../../src/server/crawl/port-observer.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createDanbooruClient } from '../../../src/server/platform/adapters/danbooru.js';
import { createMoebooruClient } from '../../../src/server/platform/adapters/yandere.js';

for (const [source, client] of [['D', createDanbooruClient], ['Y', createMoebooruClient]]) {
  test('236 ' + source + ' catalog reports each in-flight page and real HTTP result', async t => {
    const { repository, clock } = setupCrawl(t);
    const { port } = await fakeProxyLine(t, { loopbackOnly: true });
    const observations = () => repository.listPortObservations({ port }).map(row => row.outcome);
    const during = [];
    const server = http.createServer((req, res) => {
      during.push(observations());
      if (during.length === 1) res.end(JSON.stringify(Array.from({ length: 20 }, (_, i) => ({ id: 21 - i }))));
      else res.writeHead(429).end();
    });
    const origin = 'http://127.0.0.1:' + await listenFree(server);
    t.after(() => server.close());
    const fetcher = createRecordFetcher({
      clients: () => client({ origin }),
      auxiliaryEgressOf: () => ({ kind: 'port', port }),
      observe: createPortObserver({ repository, clock }),
    });
    await assert.rejects(fetcher.fetchAccountRecords(source, 'name'), /posts_failed:http_429/);
    assert.deepEqual(during, [['pending'], ['pending', 'ok']]);
    assert.deepEqual(observations(), ['429', 'ok']);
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
