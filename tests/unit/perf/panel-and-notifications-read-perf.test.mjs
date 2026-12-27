import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createPanelReader } from '../../../src/server/wiring/view-reader.js';

function explain(db, sql, params = []) {
  return db.prepare(`EXPLAIN QUERY PLAN ${sql}`).all(...params).map((r) => r.detail).join(' | ');
}

function seedScaleDb(db) {
  const now = 1_700_000_000_000;
  const repo = createIdentityRepository(db);
  db.exec('BEGIN');
  try {
    const insRound = db.prepare(
      "INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES (?, 'full-rescan', 'running', ?)",
    );
    const roundId = Number(insRound.run('scale-batch', now).lastInsertRowid);
    const insTask = db.prepare(
      `INSERT INTO crawl_task
         (round_id, artist_id, tier, scope, status, fail_count, created_at, updated_at)
       VALUES (?, ?, 1, 'full_history', ?, 1, ?, ?)`,
    );
    const insEvent = db.prepare(
      'INSERT INTO crawl_task_event (task_id, ts, kind, detail_json) VALUES (?, ?, ?, ?)',
    );
    const insRescan = db.prepare(
      'INSERT INTO rescan_queue (artist_id, status, created_at, updated_at) VALUES (?, ?, ?, ?)',
    );
    const insRescanRound = db.prepare(
      'INSERT INTO rescan_execution_round (rescan_id, round_id) VALUES (?, ?)',
    );

    const artistIds = [];
    for (let a = 0; a < 250; a += 1) {
      const artistId = repo.createArtist({ selected: a < 10 });
      repo.setSourceName(artistId, 'Y', `artist_${artistId}`);
      repo.addAccount({ artistId, platform: 'Y', accountUid: String(10000 + artistId) });
      artistIds.push(artistId);
    }

    let firstArtistTaskId = null;
    let secondTaskId = null;
    for (let i = 0; i < 3000; i += 1) {
      const artistId = artistIds[i % artistIds.length];
      const taskId = Number(insTask.run(roundId, artistId, 'failed_retryable', now + i, now + i).lastInsertRowid);
      if (i === 0) firstArtistTaskId = taskId;
      if (i === 1) secondTaskId = taskId;
      for (let e = 0; e < 6; e += 1) {
        insEvent.run(taskId, now + i * 10 + e, 'failure', JSON.stringify({ type: 'fetch', reason: 'timeout' }));
      }
    }

    for (let a = 0; a < artistIds.length; a += 1) {
      const artistId = artistIds[a];
      const status = a < 100 ? 'queued' : 'running';
      const rescanId = Number(insRescan.run(artistId, status, now + a, now + a).lastInsertRowid);
      insRescanRound.run(rescanId, roundId);
    }
    // Add unrelated pair noise so full-table scans on crawl_task_event are expensive.
    for (let p = 0; p < 5000; p += 1) {
      insEvent.run(firstArtistTaskId, now + 100000 + p, 'pair', JSON.stringify({ source: 'Y', sourcePid: String(p), similarityOk: true }));
    }
    db.exec('COMMIT');
    return { roundId, artistIds, firstArtistTaskId, secondTaskId, now };
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

test('guardrail: incremental failure/recovery event lookup uses an index instead of scanning crawl_task_event', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'r275-fail-idx-'));
  const db = openDatabase(path.join(dir, 'idx.db'));
  t.after(async () => {
    db.close();
    await fs.rm(dir, { recursive: true, force: true });
  });
  migrate(db);
  seedScaleDb(db);

  const sql = "SELECT id, task_id, ts, kind, detail_json FROM crawl_task_event WHERE id > ? AND kind IN ('failure', 'recovery') ORDER BY id";
  const plan = explain(db, sql, [100]);
  assert.doesNotMatch(plan, /\bSCAN\b/i, `incremental failure event query fell back to SCAN: ${plan}`);
  assert.match(plan, /\bSEARCH\b.*\bINDEX\b/i, `incremental failure event query must use an index: ${plan}`);
});

test('guardrail: panel and notification polling stay fast across unchanged and unrelated-write polls while reflecting mutations immediately', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'r275-panel-poll-'));
  const dbFile = path.join(dir, 'panel.db');
  const db = openDatabase(dbFile);
  const ac = new AbortController();
  t.after(async () => {
    ac.abort();
    db.close();
    await fs.rm(dir, { recursive: true, force: true });
  });
  migrate(db);
  const { artistIds, firstArtistTaskId, secondTaskId, now } = seedScaleDb(db);
  const reader = createPanelReader(dbFile, ac.signal);

  // Warm up worker and read-only connection.
  const initialCards = await reader.failures();
  const initialPanel = await reader.list({ q: '' });
  assert.equal(initialPanel.artists.length, 250);
  const key1 = `B04:${artistIds[0]}:fetch`;
  const key2 = `B04:${artistIds[1]}:fetch`;
  assert.equal(initialCards.get(key1)?.count, 72);
  assert.equal(initialCards.get(key2)?.count, 72);

  // A) Unchanged DB: repeated polling must be near-instant.
  const sFailSame = performance.now();
  for (let i = 0; i < 5; i += 1) await reader.failures();
  const failSameMs = performance.now() - sFailSame;
  assert.ok(failSameMs < 60, `5 unchanged failures() polls took ${failSameMs.toFixed(1)}ms (expected < 60ms)`);

  const sListSame = performance.now();
  for (let i = 0; i < 5; i += 1) await reader.list({ q: '' });
  const listSameMs = performance.now() - sListSame;
  assert.ok(listSameMs < 100, `5 unchanged list() polls took ${listSameMs.toFixed(1)}ms (expected < 100ms)`);

  // B) Active crawl writes unrelated pair events: data_version advances, but failure chains did not change.
  const insEvent = db.prepare('INSERT INTO crawl_task_event (task_id, ts, kind, detail_json) VALUES (?, ?, ?, ?)');
  db.exec('BEGIN');
  for (let p = 0; p < 500; p += 1) {
    insEvent.run(firstArtistTaskId, now + 500000 + p, 'pair', JSON.stringify({ source: 'Y', sourcePid: `n${p}`, similarityOk: true }));
  }
  db.exec('COMMIT');

  const sFailWrite = performance.now();
  const afterUnrelatedCards = await reader.failures();
  const failWriteMs = performance.now() - sFailWrite;
  assert.equal(afterUnrelatedCards.get(key1)?.count, 72);
  assert.ok(failWriteMs < 50, `failures() after unrelated writes took ${failWriteMs.toFixed(1)}ms (expected < 50ms)`);

  const sListWrite = performance.now();
  const afterUnrelatedPanel = await reader.list({ q: '' });
  const listWriteMs = performance.now() - sListWrite;
  assert.equal(afterUnrelatedPanel.artists.length, 250);
  assert.ok(listWriteMs < 150, `list() after unrelated writes took ${listWriteMs.toFixed(1)}ms (expected < 150ms)`);

  // B2) Task timestamp heartbeats (updated_at advancing to current time without status/failure-event changes)
  // must not trigger full failure-card recomputation on every poll.
  const bumpTaskTs = db.prepare('UPDATE crawl_task SET updated_at = ? WHERE id = ?');
  const sHeartbeat = performance.now();
  for (let i = 0; i < 5; i += 1) {
    bumpTaskTs.run(now + 600000 + i, firstArtistTaskId);
    const cards = await reader.failures();
    assert.equal(cards.get(key1)?.count, 72);
  }
  const heartbeatMs = performance.now() - sHeartbeat;
  assert.ok(heartbeatMs < 60, `5 failures() polls after updated_at-only task heartbeats took ${heartbeatMs.toFixed(1)}ms (expected < 60ms)`);

  // C) Real mutations must be reflected immediately (zero stale data).
  // C1: New failure event increments count and panel errorCount.
  insEvent.run(firstArtistTaskId, now + 900000, 'failure', JSON.stringify({ type: 'fetch', reason: 'timeout' }));
  const cardsAfterFail = await reader.failures();
  assert.equal(cardsAfterFail.get(key1)?.count, 73, 'new failure event must immediately increment notification count');
  const panelAfterFail = await reader.list({ q: '' });
  const row1 = panelAfterFail.artists.find((a) => a.artistId === artistIds[0]);
  assert.equal(row1?.tasks?.[0]?.errorCount, 73, 'new failure event must immediately increment panel errorCount');

  // C2: Recovery event clears that task's open failures immediately.
  insEvent.run(firstArtistTaskId, now + 900001, 'recovery', JSON.stringify({ type: 'fetch' }));
  const cardsAfterRecovery = await reader.failures();
  assert.equal(cardsAfterRecovery.get(key1)?.count, 66, 'recovery event must immediately clear that task open failures');

  // C3: Task status changing to done (without any new event) removes that task's open failures immediately.
  db.prepare("UPDATE crawl_task SET status = 'done' WHERE id = ?").run(secondTaskId);
  const cardsAfterDone = await reader.failures();
  assert.equal(cardsAfterDone.get(key2)?.count, 66, 'task marked done must immediately leave open failure cards');

  // C4: Artist identity/selection update is reflected immediately on list().
  const repo = createIdentityRepository(db);
  repo.setSourceName(artistIds[0], 'Y', 'renamed_artist_one');
  const panelAfterRename = await reader.list({ q: '' });
  const renamed = panelAfterRename.artists.find((a) => a.artistId === artistIds[0]);
  assert.equal(renamed?.name, 'renamed_artist_one', 'artist rename must immediately appear in panel list');

  // C5: Same-length in-place artist rename must also invalidate panel cache immediately.
  repo.setSourceName(artistIds[0], 'Y', 'renamed_artist_two');
  const panelAfterSameLen = await reader.list({ q: '' });
  const renamed2 = panelAfterSameLen.artists.find((a) => a.artistId === artistIds[0]);
  assert.equal(renamed2?.name, 'renamed_artist_two', 'same-length artist rename must immediately appear in panel list');

  // D) Burst of unrelated crawl writes (pair events + task updated_at heartbeats)
  // must reuse cached panel list instead of recomputing all 250 artists on every poll.
  const sBurstPanel = performance.now();
  for (let i = 0; i < 8; i += 1) {
    insEvent.run(firstArtistTaskId, now + 950000 + i, 'pair', JSON.stringify({ source: 'Y', sourcePid: `burst_${i}`, similarityOk: true }));
    bumpTaskTs.run(now + 950000 + i, firstArtistTaskId);
    const p = await reader.list({ q: '' });
    assert.equal(p.artists.length, 250);
  }
  const burstPanelMs = performance.now() - sBurstPanel;
  assert.ok(
    burstPanelMs < 120,
    `8 list() polls during unrelated crawl writes took ${burstPanelMs.toFixed(1)}ms (expected < 120ms via panel fingerprint cache)`,
  );
});
