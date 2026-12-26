import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import * as storage from '../../../src/server/db.js';
import { setupCrawl, createTestEngine, yRecord } from '../../unit/crawl/_crawl-fixture.js';
import { seedReading } from '../library/640-scale-fixture.mjs';
import { createPanelReader, createViewReader } from '../../../src/server/wiring/view-reader.js';
import { createDetailReader } from '../../../src/server/wiring/view-snapshot.js';
import { restoreCircleIndex } from '../../../src/server/wiring/history.js';
import { createCacheGovernor } from '../../../src/server/platform/cache-governor.js';
import { createCrawlEngineWiring } from '../../../src/server/wiring/crawl-engine.js';

test('artist, waterfall and detail read the last commit during a live write', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'r275-read-'));
  const config = { dbFile:join(dir, 'r275.db'), libraryRoot:join(dir, 'library') };
  const life = new AbortController();
  t.after(() => {
    life.abort();
    rmSync(dir, { recursive:true, force:true, maxRetries:10 });
  });
  await seedReading(dir);
  const db = storage.openDatabase(config.dbFile);
  try {
    db.exec('BEGIN IMMEDIATE; DELETE FROM work_version; DELETE FROM artist_selection');
    const panel = createPanelReader(config.dbFile, life.signal);
    const cards = createViewReader(config, life.signal);
    const detail = createDetailReader(config, life.signal);
    const [list, rows] = await Promise.all([panel.list({ q:'' }), cards([false])]);
    assert.equal(list.artists[0].artistId, 1);
    assert.equal(rows.length, 160);
    assert.equal(detail(1, null).versions[0].sourcePid, '1');
    db.exec('COMMIT');
    assert.equal(detail(1, null), null);
    assert.equal((await cards([false])).length, 0);
  } finally {
    db.close();
  }
});

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'r275-sql-'));
  const file = join(dir, 'test.db');
  const db = storage.openDatabase(file);
  const connections = [db];
  t.after(() => {
    for (const connection of connections.reverse()) connection.close();
    rmSync(dir, { recursive:true });
  });
  storage.migrate(db);
  db.exec('CREATE TABLE sample(n INTEGER PRIMARY KEY)');
  const other = new DatabaseSync(file);
  connections.push(other);
  const put = n => db.prepare('INSERT INTO sample VALUES (?)').run(n);
  const submit = fn => storage.enqueueWrite(db, fn);
  const values = connection => connection.prepare('SELECT n FROM sample ORDER BY n').all().map(row => row.n);
  return { file, db, other, connections, put, submit, values };
}

test('foreground snapshot excludes dirty writes, pins one commit and rejects DML', t => {
  const { file, db, connections, put, values } = fixture(t);
  const reader = storage.openReader(file);
  connections.push(reader);
  assert.equal(reader.prepare('PRAGMA journal_mode').get().journal_mode, 'wal');
  put(1);
  storage.withReadSnapshot(reader, () => {
    db.exec('BEGIN IMMEDIATE');
    put(2);
    assert.deepEqual(values(reader), [1]);
    db.exec('COMMIT');
    assert.deepEqual(values(reader), [1]);
  });
  assert.deepEqual(values(reader), [1, 2]);
  assert.throws(() => reader.exec('DELETE FROM sample'), /readonly/i);
});

test('hot panel, card owner and album reads use covering plans', t => {
  const { db } = fixture(t);
  for (const sql of [
    "SELECT COUNT(*), MAX(updated_at) FROM crawl_task WHERE status = 'done'",
    'SELECT artist_id FROM crawl_work WHERE work_id = 42 ORDER BY id LIMIT 1',
    "SELECT source_pid, image_count FROM work_source WHERE source='D' AND source_pid >= 'a!0' AND source_pid < 'a!:'",
  ]) {
    const plan = db.prepare('EXPLAIN QUERY PLAN ' + sql).all().map(row => row.detail).join(' ');
    assert.match(plan, /COVERING INDEX/i, sql + ' — ' + plan);
    assert.doesNotMatch(plan, /TEMP B-TREE/);
  }
});

test('concurrent submissions share commit, preserve order and isolate failed units', async t => {
  const { submit, put, values, db, other } = fixture(t);
  const result = await Promise.allSettled([
    submit(() => { put(1); return 'one'; }),
    submit(() => { put(2); put(1); }),
    submit(() => {
      assert.deepEqual(values(db), [1]);
      assert.deepEqual(values(other), []);
      put(3);
    }),
  ]);
  assert.deepEqual(result.map(r => r.status), ['fulfilled', 'rejected', 'fulfilled']);
  assert.equal(result[0].value, 'one');
  assert.match(result[1].reason.message, /UNIQUE/);
  assert.deepEqual(values(other), [1, 3]);
});

test('lock waits yield to foreground reads, retry once available and drain a burst', async t => {
  const { db, submit, put, other, values } = fixture(t);
  put(0);
  other.exec('BEGIN IMMEDIATE');
  const jobs = Array.from({ length: 130 }, (_, i) => submit(() => put(i + 1)));
  const release = new Promise(resolve => setTimeout(() => {
    const visible = values(db);
    other.exec('ROLLBACK');
    resolve(visible);
  }, 35));
  await Promise.all(jobs);
  assert.deepEqual(await release, [0]);
  assert.deepEqual(values(other), Array.from({ length:131 }, (_, i) => i));
});

test('a failed deferred constraint rejects all receipts and leaves the writer usable', async t => {
  const { db, submit, put, other, values } = fixture(t);
  db.exec('CREATE TABLE child(n INTEGER REFERENCES sample(n) DEFERRABLE INITIALLY DEFERRED)');
  const results = await Promise.allSettled([
    submit(() => put(1)),
    submit(() => db.exec('INSERT INTO child VALUES (9)')),
  ]);
  assert.deepEqual(results.map(r => r.status), ['rejected', 'rejected']);
  assert.deepEqual(values(other), []);
  await submit(() => put(3));
  assert.deepEqual(values(other), [3]);
});

test('crawl heartbeat bursts coalesce without losing cursor, release or completion', async t => {
  const crawl = setupCrawl(t);
  const { db, scheduler, rounds, repository } = crawl;
  const round = rounds.ensureStartupRound();
  const { task } = scheduler.ensureTask({ roundId:round.id, artistId:1, scope:'incremental' });
  repository.updateTask(task.id, { status:'running' });
  db.exec(`CREATE TEMP TABLE pulses(ts);
    CREATE TEMP TRIGGER observe AFTER UPDATE OF updated_at ON crawl_task
    WHEN NEW.status='running' AND NEW.progress_json IS NULL
    BEGIN INSERT INTO pulses VALUES (NEW.updated_at); END;`);
  const engine = createTestEngine(crawl, {
    accountsOf: () => [{ platform:'Y', accountUid:'test' }],
    fetchRecords: async (site, uid, auth, { onProgress }) => {
      for (let i = 0; i < 200; i++) onProgress();
      return [yRecord(1), yRecord(2)];
    },
  });
  await engine.executeTask(task);
  const saved = repository.getTask(task.id);
  assert.equal(saved.status, 'done');
  assert.equal(JSON.parse(saved.progress_json).record, 2);
  assert.equal(crawl.gates.releaseSet(round.id).length, 2);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM pulses').get().n, 1);
});

test('startup history rechecks current metadata and commits multiple slices through the live writer', async t => {
  const { db, other, put, values } = fixture(t);
  db.exec(`WITH RECURSIVE ids(id) AS (VALUES(1) UNION ALL SELECT id+1 FROM ids WHERE id<40)
    INSERT INTO work(id,created_at) SELECT id,id FROM ids;
    INSERT INTO work_source(work_id,source,source_pid,status,origin_url)
      SELECT id,'Y',id,'available','https://example.invalid/'||id FROM work;
    INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
      SELECT id,'{"tags":["group"],"types":{"group":"circle"}}','Y',id FROM work;`);
  const life = new AbortController();
  let turns = 0;
  await restoreCircleIndex(db, row => {
    assert.equal(row.tagTypes.group, 'circle');
    put(row.work_id);
  }, life.signal, () => {
    if (!turns++) other.exec("UPDATE work_meta SET meta_source='D' WHERE work_id=1");
  });
  assert.ok(turns > 1);
  assert.deepEqual(values(other), Array.from({ length:39 }, (_, i) => i+2));
  life.abort();
  await restoreCircleIndex(db, () => assert.fail(), life.signal, () => assert.fail());
});

test('space reclamation separates successive batches without losing writes', async t => {
  const { db, file, submit, other, put, values } = fixture(t);
  db.exec('CREATE TABLE waste AS SELECT zeroblob(1000000); DROP TABLE waste');
  const governor = createCacheGovernor({ db, dataDir:join(file, '..') });
  await Promise.all([
    submit(() => put(1)),
    governor.compress(),
    submit(() => {
      assert.deepEqual(values(other), [1]);
      assert.equal(db.prepare('PRAGMA freelist_count').get().freelist_count, 0);
      put(2);
    }),
  ]);
  assert.deepEqual(values(other), [1, 2]);
});

test('an exhausted external lock budget rejects unstarted work and releases the queue', async t => {
  const { db, other, submit, put, values } = fixture(t);
  db.exec('PRAGMA busy_timeout = 20');
  other.exec('BEGIN IMMEDIATE');
  let calls = 0;
  await assert.rejects(submit(() => { calls++; put(1); }), /locked/);
  other.exec('ROLLBACK');
  assert.equal(calls, 0);
  assert.equal(db.prepare('PRAGMA busy_timeout').get().timeout, 20);
  await submit(() => put(2));
  assert.deepEqual(values(other), [2]);
});

test('concurrent visits keep metadata, source events and progress attached to the right artist', async t => {
  const { db, repository, rounds, scheduler, queue, clock } = setupCrawl(t);
  const { engine } = createCrawlEngineWiring({
    db, clock, crawlRepo:repository, crawlRounds:rounds, crawlScheduler:scheduler, crawlQueue:queue,
    accountsOf: id => [{ platform:'Y', accountUid:String(id) }],
    accountRecordsOf: async (source, uid) => [{ ...yRecord(uid), tags:['artist-' + uid] }],
    coverProvider: { coverOf: async () => ({ coverState:'available' }), isConnected: () => true },
    similarity: async () => ({ ok:true }),
  });
  const round = rounds.ensureStartupRound();
  const tasks = [1, 2, 3].map(artistId =>
    scheduler.ensureTask({ roundId:round.id, artistId, scope:'incremental' }).task);
  await Promise.all(tasks.map(task => engine.executeTask(task)));
  const rows = db.prepare(`SELECT w.artist_id, m.tags_json, t.status, t.progress_json,
    (SELECT COUNT(*) FROM crawl_task_event e WHERE e.task_id=t.id AND e.kind='source_fetched') AS events
    FROM crawl_work w JOIN work_meta m ON m.work_id=w.work_id
    JOIN crawl_task t ON t.round_id=w.round_id AND t.artist_id=w.artist_id ORDER BY w.artist_id`).all();
  assert.equal(rows.length, 3);
  for (const row of rows) {
    assert.equal(row.events, 1);
    assert.equal(row.status, 'done');
    assert.equal(JSON.parse(row.progress_json).record, 1);
    assert.match(row.tags_json, new RegExp('artist-' + row.artist_id));
  }
});
