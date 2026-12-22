import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { setImmediate as yieldToIO } from 'node:timers/promises';
import { createBacklinkIndex } from '../../../src/server/platform/works/backlink-index.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createPreviewCache } from '../../../src/server/preview/cache.js';
import { createDetailQueue } from '../../../src/server/preview/detail-queue.js';
import { migrate, withTransaction } from '../../../src/server/db.js';
import { cacheImageComputation } from '../../../src/server/image/content-cache.js';

const compare = createRequire(import.meta.url)('../../../src/server/similarity/native/pair.node');

test('681 Rust metrics cover grayscale, gradient boundaries, RGB, pHash and offset views', () => {
  const left = Buffer.alloc(2075, 255).subarray(3);
  const right = Buffer.alloc(2072, 0);
  right[0] = 2;
  right[1025] = 1;
  right[1024 + 271] = 2; // Last column never compares into RGB.
  right[2071] = 3;
  const out = new Uint32Array(4);
  assert.deepEqual([...compare(left, right, out)], [510, 1, 768 * 255, 62]);
  assert.deepEqual([...compare(right, left, out)], [510, 1, 768 * 255, 62]);
  assert.throws(() => compare(left, right.subarray(1), out), TypeError);
  assert.throws(() => compare(left, right, new Uint8Array(16)), TypeError);
  assert.throws(() => compare(left, right), TypeError);
});

test('681 matching size and midpoint never authorize different content', async () => {
  const read = cacheImageComputation(async bytes => bytes[0]);
  const input = Buffer.alloc(64);
  assert.equal(await read(input), 0);
  input[0] = 8;
  assert.equal(await read(input), 8);
});

test('594 startup backlink index yields, respects rollback and preserves earliest trusted work', async t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(`CREATE TABLE work_source (id INTEGER PRIMARY KEY, origin_url TEXT, work_id INTEGER, source TEXT);
    WITH RECURSIVE n(i) AS (VALUES(1) UNION ALL SELECT i+1 FROM n WHERE i < 600)
    INSERT INTO work_source SELECT i, 'https://www.pixiv.net/artworks/' || i, i, 'Y' FROM n;
    UPDATE work_source SET origin_url = 'https://pixiv.net.invalid/artworks/1' WHERE id = 1;
    UPDATE work_source SET origin_url = 'https://pixiv.net/artworks/2' WHERE id = 600;`);
  const links = createBacklinkIndex(db);
  const count = () => db.prepare('SELECT count(*) AS n FROM temp.pixiv_work').get().n;
  assert.equal(count(), 0);
  assert.throws(() => withTransaction(db, () => {
    assert.equal(links.lookup('500').work_id, 500);
    throw Error('rollback');
  }), /rollback/);
  assert.equal(count(), 0);
  const abort = new AbortController();
  const pending = links.warm(abort.signal);
  await yieldToIO();
  assert.ok(count() > 0 && count() < 599);
  abort.abort();
  await pending;
  const resumed = createBacklinkIndex(db);
  await resumed.warm(new AbortController().signal);
  assert.equal(count(), 598);
  assert.equal(resumed.lookup('1'), undefined);
  assert.equal(resumed.lookup('2').work_id, 2);
  assert.equal(resumed.lookup('500').work_id, 500);
});

test('638 active work is distinct per round and artist, excluding closed rounds', t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  migrate(db);
  const repo = createCrawlRepository(db);
  for (const batchId of ['a', 'b', 'c']) {
    const { id } = repo.createRound({ batchId, kind: 'incremental', startedAt: 1 });
    for (const artistId of [9, 7, 9]) {
      repo.createTask({ roundId: id, artistId, tier: 1, scope: 'incremental', now: 1 });
    }
  }
  db.exec("UPDATE crawl_round SET status='closed' WHERE id=2");
  assert.deepEqual(repo.listActiveRounds().map(row => [row.id, row.artist_id]), [[1,7], [1,9], [3,7], [3,9]]);
});

test('95/1088 two stalled admissions cannot delay cached HD or disclose it across scopes', async () => {
  const gate = Promise.withResolvers();
  const calls = [];
  const cache = createPreviewCache({ fetchPreview: async args => {
    calls.push(args.workId);
    if (args.workId !== 3) await gate.promise;
    return { ok: true, body: Buffer.from(args.scope) };
  } });
  const readCached = args => cache.get(args, { cachedOnly: true });
  const queue = createDetailQueue({ fetchDetail: cache.get, readCached });
  const item = { workId: 3, version: 'v1', scope: 'A' };
  await cache.get(item);
  const held = [1, 2].map(workId => queue.open({ ...item, workId }));
  try {
    const hit = await Promise.race([queue.open(item), yieldToIO().then(() => null)]);
    assert.equal(hit?.body.toString(), 'A');
    assert.equal(readCached({ ...item, version: 'v2' }), null);
    const other = queue.open({ ...item, scope: 'B' });
    assert.deepEqual(calls, [3, 1, 2]);
    gate.resolve();
    assert.equal((await other).body.toString(), 'B');
  } finally {
    gate.resolve();
    await Promise.all(held);
  }
});
