import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import sharp from 'sharp';
import { listenFree } from '../_listen.js';
import { fakeProxyLine } from './_fixture.js';
import { FULL } from '../../unit/platform/port-pool-helpers.js';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createPortObserver } from '../../../src/server/crawl/port-observer.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createPixivClient } from '../../../src/server/platform/adapters/pixiv.js';
import { createCoverFetcher } from '../../../src/server/cover/fetcher.js';

// 第6阶段 06-02：P Ajax 与图片请求必须分别可观测、可核算。
// 本用例走真实 cover/fetcher → 端口池 → 本地 P 客户端 HTTP 请求，只把外站替换为
// 127.0.0.1 回环；断言同一封面取图链中的元数据 Ajax 与图片都进入 port_observation。
test('phase6 upstream: a P cover metadata Ajax request must be observed separately from its image', async context => {
  const png = await sharp({ create: { width: 16, height: 16, channels: 3, background: 'white' } }).png().toBuffer();
  const hits = { ajax: 0, image: 0 };
  const origin = createServer((request, response) => {
    if (request.url === '/ajax/illust/1/pages') {
      hits.ajax += 1;
      const body = JSON.stringify({
        error: false,
        body: [{
          urls: {
            original: `http://127.0.0.1:${origin.address().port}/image.png`,
            small: `http://127.0.0.1:${origin.address().port}/image.png`,
            regular: `http://127.0.0.1:${origin.address().port}/image.png`,
          },
          width: 16,
          height: 16,
        }],
      });
      response.writeHead(200, { 'content-type': 'application/json' }).end(body);
      return;
    }
    hits.image += 1;
    response.writeHead(200, { 'content-type': 'image/png' }).end(png);
  });
  const originPort = await listenFree(origin);
  context.after(() => origin.close());

  const db = openDatabase(':memory:');
  migrate(db);
  context.after(() => db.close());
  const repository = createCrawlRepository(db);
  const { port } = await fakeProxyLine(context, { loopbackOnly: true });
  let observer;
  const pool = createPortPool({ candidates: () => [port], recorder: task => observer.taskRecorder(task) });
  observer = createPortObserver({ repository, pool, candidates: [port] });
  pool.setQualification(port, { ...FULL, cookies: 'fixture' });

  const client = createPixivClient({ origin: `http://127.0.0.1:${originPort}` });
  const fetcher = createCoverFetcher({
    priority: { pick: () => 'P' },
    clients: () => client,
    session: () => ({ accountUid: 'u1', cookies: 'fixture' }),
    pool,
  });
  const facts = { versions: [{ source: 'P', sourcePid: '1', status: 'ok' }] };
  const result = await fetcher.fetchCover(facts, 'background');
  assert.equal(result.ok, true);
  assert.deepEqual(hits, { ajax: 1, image: 1 }, 'the real metadata Ajax and image request must both be sent');

  const rows = repository.listPortObservations({ port, limit: null }).reverse();
  assert.deepEqual(
    rows.map(row => [row.detail?.kind, row.detail?.category, row.outcome]),
    [
      ['ajax', 'detail', 'ok'],
      ['image', 'cover', 'ok'],
    ],
  );
});
