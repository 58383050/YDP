import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import sharp from 'sharp';
import { listenFree } from '../_listen.js';
import { fakeProxyLine } from '../platform/_fixture.js';
import { FULL } from '../../unit/platform/port-pool-helpers.js';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createPortObserver } from '../../../src/server/crawl/port-observer.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createCoverFetcher } from '../../../src/server/cover/fetcher.js';
import { createHdFetcher } from '../../../src/server/preview/hd.js';
import { createHttpTransfer } from '../../../src/server/download/transfer.js';

test('221 P cover, prefetch and both original transfers record one observation per image', async context => {
  const db = openDatabase(':memory:');
  context.after(() => db.close());
  migrate(db);
  const repository = createCrawlRepository(db);
  const png = await sharp({ create: { width: 16, height: 16, channels: 3, background: 'white' } }).png().toBuffer();
  const origin = createServer((request, response) => response.writeHead(200, { 'content-type': 'image/png' }).end(png));
  const url = `http://127.0.0.1:${await listenFree(origin)}/image.png`;
  context.after(() => origin.close());
  const { port } = await fakeProxyLine(context, { loopbackOnly: true });
  const pool = createPortPool({ candidates: () => [port], recorder: task => observer.taskRecorder(task) });
  const observer = createPortObserver({ repository, pool, candidates: [port] });
  pool.setQualification(port, { ...FULL, cookies: 'fixture' });
  const facts = { versions: [{ source: 'P', sourcePid: '1', status: 'ok' }] };
  const dependencies = {
    pool, factsOf: () => facts, priority: { pick: () => 'P' },
    session: () => ({ accountUid: 'u1', cookies: 'fixture' }),
    clients: () => ({ origin: new URL(url).origin, fetchIllustPages: async (_, { egress }) => {
      assert.equal(egress.recorder, undefined);
      return { ok: true, pages: [{ originUrl: url, coverUrl: url }] };
    } }),
  };
  assert.equal((await createCoverFetcher(dependencies).fetchCover(facts, 'preview')).ok, true);
  assert.equal((await createHdFetcher(dependencies).fetchPrefetch({ workId: 1, scope: 'P:u1' })).ok, true);
  const transfer = createHttpTransfer({ pool, openSink: () => ({ write() {}, close() {}, discard() {} }) });
  await transfer({ url, stream: false });
  await transfer({ url, stream: true });
  const rows = repository.listPortObservations({ port, limit: null }).reverse();
  assert.deepEqual(rows.map(row => row.detail.category), ['cover', 'preview', 'original', 'original']);
  for (const row of rows) {
    assert.deepEqual([row.detail.source, row.detail.kind, row.outcome, row.status], ['P', 'image', 'ok', 200]);
    assert.ok(row.detail.elapsedMs >= 0);
  }
});
