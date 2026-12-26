import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { setImmediate as turn } from 'node:timers/promises';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createGates } from '../../../src/server/crawl/gates.js';
import { createPublishing } from '../../../src/server/crawl/publishing.js';
import { createRounds } from '../../../src/server/crawl/rounds.js';
import { createPerformanceDiagnostics } from '../../../src/server/perf/diagnostics.js';
import { createCrawlEngineWiring } from '../../../src/server/wiring/crawl-engine.js';
import { setupCrawl, yRecord } from '../crawl/_crawl-fixture.js';

function explain(db, sql, params = []) {
  return db.prepare(`EXPLAIN QUERY PLAN ${sql}`).all(...params).map((r) => r.detail).join(' | ');
}

test('guardrail: file-backed SQLite enforces WAL production pragmas and indexed hot-path queries', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'r275-db-guardrail-'));
  const db = openDatabase(path.join(dir, 'guardrail.db'));
  t.after(async () => {
    db.close();
    await fs.rm(dir, { recursive: true, force: true });
  });
  migrate(db);

  // 1) Production SQLite connection baseline (applies to any language/driver opening the DB).
  assert.equal(String(db.prepare('PRAGMA journal_mode').get().journal_mode).toLowerCase(), 'wal');
  assert.equal(Number(db.prepare('PRAGMA synchronous').get().synchronous), 1, 'WAL DB must use synchronous = NORMAL (1)');
  assert.ok(Number(db.prepare('PRAGMA cache_size').get().cache_size) <= -65536, 'cache_size must be at least 64 MiB');
  assert.equal(Number(db.prepare('PRAGMA temp_store').get().temp_store), 2, 'temp_store must be MEMORY (2)');
  assert.ok(Number(db.prepare('PRAGMA busy_timeout').get().timeout) >= 5000, 'busy_timeout must be >= 5000 ms');

  // 2) Seed realistic scale so the SQLite query planner reflects production cardinality.
  const now = 1_700_000_000_000;
  db.exec('BEGIN');
  try {
    const insArtist = db.prepare("INSERT INTO artist (id, source_names, status) VALUES (?, '{}', 'confirmed')");
    const insRound = db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES (?, 'incremental', 'settling', ?)");
    const insWork = db.prepare('INSERT INTO work (id, created_at) VALUES (?, ?)');
    const insCrawl = db.prepare(
      'INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, initial_site, released_at) VALUES (?, ?, ?, ?, ?, ?, 0, NULL)',
    );
    const insPair = db.prepare(
      `INSERT INTO similarity_pair
         (artist_id, round_id, work_id, page_key, peer_work_id, peer_page_key, pair_result, pair_state, pair_origin, reason, created_at)
       VALUES (?, NULL, ?, '', ?, '', 'no_match', 'completed', 'admission', NULL, ?)`,
    );
    for (let a = 1; a <= 20; a += 1) insArtist.run(a);
    const roundId = Number(insRound.run('b-guard', now).lastInsertRowid);
    for (let i = 1; i <= 4000; i += 1) {
      const aid = ((i - 1) % 20) + 1;
      insWork.run(i, now);
      insCrawl.run(roundId, 'Y', i, aid, 'gate_pending', now);
      if (i <= 500) insPair.run(aid, i, i + 10000, now);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  // 3) Hot-path SQL queries must hit indexes (never fall back to full table SCAN).
  const checks = [
    {
      name: 'scoped gate_pending lookup',
      sql: `SELECT work_id, source, artist_id FROM crawl_work
             WHERE round_id = ? AND release_state = 'gate_pending' AND artist_id = ?`,
      params: [1, 1],
    },
    {
      name: 'workArtistId owner lookup',
      sql: 'SELECT artist_id FROM crawl_work WHERE work_id = ? LIMIT 1',
      params: [100],
    },
    {
      name: 'dedup backfill artist pair chunk',
      sql: 'SELECT rowid, work_id, peer_work_id FROM similarity_pair WHERE artist_id = ? AND rowid > ? ORDER BY rowid LIMIT 512',
      params: [1, 0],
    },
    {
      name: 'crawl_task status lookup',
      sql: 'SELECT id, artist_id FROM crawl_task WHERE round_id = ? AND status = ?',
      params: [1, 'queued'],
    },
  ];
  for (const check of checks) {
    const plan = explain(db, check.sql, check.params);
    assert.doesNotMatch(plan, /\bSCAN\b/i, `${check.name} fell back to full table SCAN: ${plan}`);
    assert.match(plan, /\bSEARCH\b.*\bINDEX\b/i, `${check.name} must use an index: ${plan}`);
  }
});

test('guardrail: scoped publishing settle stays fast with 20,000 unrelated gate_pending rows', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'r275-settle-scale-'));
  const db = openDatabase(path.join(dir, 'scale.db'));
  t.after(async () => {
    db.close();
    await fs.rm(dir, { recursive: true, force: true });
  });
  migrate(db);

  const now = 1_700_000_000_000;
  const targetArtistId = 99;
  const targetWorkId = 999999;
  let targetRoundId;

  db.exec('BEGIN');
  try {
    const insArtist = db.prepare("INSERT INTO artist (id, source_names, status) VALUES (?, '{}', 'confirmed')");
    const insRound = db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES (?, 'incremental', 'settling', ?)");
    const insWork = db.prepare('INSERT INTO work (id, created_at) VALUES (?, ?)');
    const insCrawl = db.prepare(
      'INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, initial_site, released_at) VALUES (?, ?, ?, ?, ?, ?, 0, NULL)',
    );
    for (let a = 1; a <= 40; a += 1) insArtist.run(a);
    insArtist.run(targetArtistId);

    const roundIds = [];
    for (let r = 1; r <= 10; r += 1) {
      roundIds.push(Number(insRound.run(`b-${r}`, now + r).lastInsertRowid));
    }
    targetRoundId = roundIds[0];

    // 20,000 unrelated gate_pending rows across 10 rounds and 40 artists.
    for (let i = 1; i <= 20000; i += 1) {
      const roundId = roundIds[(i - 1) % roundIds.length];
      const artistId = ((i - 1) % 40) + 1;
      insCrawl.run(roundId, 'Y', i, artistId, 'gate_pending', now);
    }

    // Target artist's single work ready to release.
    insWork.run(targetWorkId, now);
    insCrawl.run(targetRoundId, 'Y', targetWorkId, targetArtistId, 'gate_pending', now);
    const taskId = Number(
      db.prepare("INSERT INTO crawl_task (round_id, artist_id, scope, status, created_at, updated_at) VALUES (?, ?, 'incremental', 'done', ?, ?)")
        .run(targetRoundId, targetArtistId, now, now).lastInsertRowid,
    );
    db.exec('COMMIT');
    const repository = createCrawlRepository(db);
    repository.appendTaskEvent({
      taskId,
      ts: now,
      kind: 'pair',
      detail: { workId: targetWorkId, source: 'Y', sourcePid: '999999', coverOk: true, similarityOk: true, pendingWorks: [] },
    });
  } catch (err) {
    try { db.exec('ROLLBACK'); } catch { /* ignore */ }
    throw err;
  }

  const repository = createCrawlRepository(db);
  const rounds = createRounds({ repository, clock: () => now + 1000 });
  const gates = createGates({ repository, clock: () => now + 1000 });
  const publishing = createPublishing({ repository, rounds, gates, isImportPending: () => false });

  const t0 = performance.now();
  publishing.settle({ workIds: [targetWorkId] });
  const elapsedMs = performance.now() - t0;

  assert.ok(elapsedMs < 200, `scoped settle over 20k gate_pending rows took ${elapsedMs.toFixed(1)} ms (limit 200 ms)`);
  const released = db.prepare('SELECT release_state FROM crawl_work WHERE round_id = ? AND work_id = ?').get(targetRoundId, targetWorkId);
  assert.equal(released.release_state, 'released');
  const stillPending = db.prepare("SELECT count(*) AS n FROM crawl_work WHERE release_state = 'gate_pending'").get().n;
  assert.equal(stillPending, 20000, 'unrelated gate_pending rows must stay untouched');
});

test('guardrail: cover-ready burst and overlapping wakeups keep tracked active tasks bounded', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'r275-burst-guardrail-'));
  const diagnostics = createPerformanceDiagnostics({ dataDir: dir, observe: false });
  t.after(async () => {
    await diagnostics.close();
    await fs.rm(dir, { recursive: true, force: true });
  });

  const c = setupCrawl(t);
  const roundId = c.rounds.ensureStartupRound().id;
  const { task } = c.scheduler.ensureTask({ roundId, artistId: 1, scope: 'incremental' });
  const hold = Promise.withResolvers();
  const inSimilarity = Promise.withResolvers();
  let calls = 0;

  const wiring = createCrawlEngineWiring({
    db: c.db,
    crawlRepo: c.repository,
    crawlRounds: c.rounds,
    crawlScheduler: c.scheduler,
    crawlQueue: c.queue,
    clock: c.clock,
    accountsOf: () => [{ platform: 'Y', accountUid: '1' }],
    accountRecordsOf: async () => [yRecord(77)],
    coverProvider: {
      isConnected: () => true,
      coverOf: async () => ({ coverState: 'available' }),
    },
    similarity: async () => {
      calls += 1;
      if (calls === 1) {
        inSimilarity.resolve();
        await hold.promise;
        return { ok: false, pendingWorks: [888] };
      }
      return { ok: true };
    },
    perfDiagnostics: diagnostics,
  });

  const run = wiring.engine.executeTask(task);
  await inSimilarity.promise;

  // Fire 150 rapid cover-ready notifications (including the awaited workId 888) while similarity is blocked.
  const burst = [];
  for (let i = 0; i < 150; i += 1) {
    burst.push(wiring.onCoverReady({ workId: i === 75 ? 888 : 5000 + i }));
  }
  await Promise.all(burst);
  for (let i = 0; i < 5; i += 1) await turn();

  diagnostics.snapshot('during-cover-ready-burst');
  hold.resolve();
  await run;
  diagnostics.snapshot('after-cover-ready-burst');
  await diagnostics.flush();

  const files = (await fs.readdir(path.join(dir, 'perf-diagnostics'))).filter((f) => f.endsWith('.ndjson'));
  const rows = [];
  for (const name of files) {
    const text = await fs.readFile(path.join(dir, 'perf-diagnostics', name), 'utf8');
    rows.push(...text.trim().split('\n').filter(Boolean).map(JSON.parse));
  }
  const during = rows.find((r) => r.event === 'stall.snapshot' && r.detail?.reason === 'during-cover-ready-burst');
  const after = rows.find((r) => r.event === 'stall.snapshot' && r.detail?.reason === 'after-cover-ready-burst');
  assert.ok(during && after);
  const coverReadyActive = during.detail.activeTasks.filter((item) => item.name === 'crawl.cover_ready').length;
  assert.equal(coverReadyActive, 0, '150 cover-ready events without pending receipts must not pile up active tasks');
  assert.equal(calls, 2, 'awaited cover arriving during the burst must still trigger retry');
  assert.equal(c.repository.listLatestPairReceipts()[0].similarityOk, true);
  assert.equal(after.detail.activeTasks.length, 0);
});
