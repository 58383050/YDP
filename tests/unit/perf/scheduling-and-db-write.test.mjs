import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRecordPairs } from '../../../src/server/crawl/record-pairs.js';
import { createArtistCrawlRead } from '../../../src/server/crawl/artist-panel-read.js';
import { createOpenFailureIndex } from '../../../src/server/crawl/open-failure-index.js';
import { createTaskDrain } from '../../../src/server/crawl/task-drain.js';
import { maintainWal } from '../../../src/server/db-lifecycle.js';
import { migrate, openDatabase, openReader } from '../../../src/server/db.js';
import { setupCrawl } from '../crawl/_crawl-fixture.js';

test('onCoverReady runs recovery pairs concurrently up to MAX_PAIR_CONCURRENCY and resolves per wave without pinning earlier callers', async () => {
  const workAStarted = Promise.withResolvers();
  const workBStarted = Promise.withResolvers();
  const releaseWave1 = Promise.withResolvers();
  const wave2Started = Promise.withResolvers();
  const releaseWave2 = Promise.withResolvers();

  let active = 0;
  let maxActive = 0;

  const pendingByCover = new Map([
    [901, [
      { taskId: 1, detail: { workId: 101, source: 'Y', sourcePid: '101', resolution: '100x100', pageKey: null } },
      { taskId: 1, detail: { workId: 102, source: 'Y', sourcePid: '102', resolution: '100x100', pageKey: null } },
    ]],
    [902, [
      { taskId: 1, detail: { workId: 103, source: 'Y', sourcePid: '103', resolution: '100x100', pageKey: null } },
    ]],
  ]);

  const recordPairs = createRecordPairs({
    repository: {
      getTask: (id) => ({ id, artist_id: 1, round_id: 1 }),
      listPairReceiptsAwaitingCover: (coverWorkId) => pendingByCover.get(coverWorkId) ?? [],
      appendTaskEvent: () => {},
    },
    gates: {},
    admission: {},
    clock: () => Date.now(),
    publishing: { settle: () => {} },
    pairs: {
      cover: async () => ({ ok: true }),
      async similarity({ workId }) {
        active += 1;
        maxActive = Math.max(maxActive, active);
        try {
          if (workId === 101) {
            workAStarted.resolve();
            await releaseWave1.promise;
          } else if (workId === 102) {
            workBStarted.resolve();
            await releaseWave1.promise;
          } else if (workId === 103) {
            wave2Started.resolve();
            await releaseWave2.promise;
          }
          return { ok: true };
        } finally {
          active -= 1;
        }
      },
    },
  });

  let wave1Done = false;
  const r1 = recordPairs.onCoverReady({ workId: 901, artistId: 1 }).then(() => { wave1Done = true; });
  await workAStarted.promise;

  const bEntered = await Promise.race([
    workBStarted.promise.then(() => true),
    new Promise((resolve) => setTimeout(() => resolve(false), 100)),
  ]);
  assert.equal(bEntered, true, 'recovery pairs in the same wave should run concurrently');
  assert.ok(maxActive >= 2, `expected concurrent recovery pairs >= 2, got ${maxActive}`);

  const r2 = recordPairs.onCoverReady({ workId: 902, artistId: 1 });
  releaseWave1.resolve();
  await wave2Started.promise;

  const r1SettledBeforeWave2 = await Promise.race([
    r1.then(() => true),
    new Promise((resolve) => setTimeout(() => resolve(false), 100)),
  ]);
  assert.equal(r1SettledBeforeWave2, true, 'earlier onCoverReady must resolve after its own wave finishes without pinning on later waves');
  assert.equal(wave1Done, true);

  releaseWave2.resolve();
  await r2;
});

test('cross-round artist releaseSet and gatePendingGroups use crawl_work indexes instead of scanning crawl_round', (context) => {
  const { db, repository } = setupCrawl(context);
  const prepare = db.prepare.bind(db);
  const fullScans = [];
  const usedIndexes = [];
  context.mock.method(db, 'prepare', (sql) => {
    for (const row of prepare(`EXPLAIN QUERY PLAN ${sql}`).all()) {
      if (/\bSCAN (crawl_round|crawl_work|r|w)\b(?! USING (?:COVERING )?INDEX)/.test(row.detail)) {
        fullScans.push({ sql: sql.replace(/\s+/g, ' ').trim(), detail: row.detail });
      }
      if (/USING (?:COVERING )?INDEX (\S+)/.test(row.detail)) {
        usedIndexes.push(row.detail);
      }
    }
    return prepare(sql);
  });

  repository.listWorksByState(null, ['released', 'partial_released'], 205);
  repository.listGatePendingGroups();

  assert.deepEqual(
    fullScans,
    [],
    `expected indexed lookups without full table scan, got: ${JSON.stringify(fullScans)}`,
  );
  assert.ok(
    usedIndexes.some((d) => d.includes('idx_crawl_work_artist_release')),
    `expected idx_crawl_work_artist_release, got: ${JSON.stringify(usedIndexes)}`,
  );
  assert.ok(
    usedIndexes.some((d) => d.includes('idx_crawl_work_gate_pending')),
    `expected idx_crawl_work_gate_pending, got: ${JSON.stringify(usedIndexes)}`,
  );
});

test('createArtistCrawlRead uses covering partial indexes instead of temp sort and full event scans', (context) => {
  const { db } = setupCrawl(context);
  const prepare = db.prepare.bind(db);
  const plans = [];
  const rescanPlans = [];
  context.mock.method(db, 'prepare', (sql) => {
    for (const row of prepare(`EXPLAIN QUERY PLAN ${sql}`).all()) {
      plans.push(row.detail);
      if (sql.includes('rescan_execution_round')) rescanPlans.push(row.detail);
    }
    return prepare(sql);
  });

  createArtistCrawlRead(db);

  assert.equal(
    rescanPlans.some((d) => d.includes('USE TEMP B-TREE FOR ORDER BY')),
    false,
    `rescans must not allocate TEMP B-TREE FOR ORDER BY, got: ${JSON.stringify(rescanPlans)}`,
  );
  assert.equal(
    plans.some((d) => d.includes('idx_crawl_task_event_task_ts')),
    false,
    `success must not scan crawl_task_event via idx_crawl_task_event_task_ts, got: ${JSON.stringify(plans)}`,
  );
  for (const idx of [
    'idx_crawl_task_full_history_artist_round',
    'idx_crawl_task_not_done_artist_round',
    'idx_crawl_task_event_source_fetched',
    'idx_crawl_task_event_page_facts_pending',
    'idx_crawl_task_event_page_facts_known',
  ]) {
    assert.ok(
      plans.some((d) => d.includes(idx)),
      `expected covering partial index ${idx}, got: ${JSON.stringify(plans)}`,
    );
  }
});

test('createOpenFailureIndex avoids full open-task scan and preserves fingerprint when unrelated tasks change', (context) => {
  const dir = mkdtempSync(join(tmpdir(), 'r275-ofi-'));
  const dbFile = join(dir, 'test.db');
  const writer = openDatabase(dbFile);
  migrate(writer);
  const reader = openReader(dbFile);
  context.after(() => {
    reader.close();
    writer.close();
    rmSync(dir, { recursive: true, force: true });
  });

  writer.prepare("INSERT INTO artist (id, status) VALUES (1, 'confirmed'), (2, 'confirmed')").run();
  writer.prepare("INSERT INTO crawl_round (id, batch_id, kind, status, started_at) VALUES (1, 1, 'full-rescan', 'running', 100)").run();
  writer.prepare(
    "INSERT INTO crawl_task (id, round_id, artist_id, scope, status, tier, created_at, updated_at) VALUES (10, 1, 1, 'full_history', 'failed_retryable', 1, 100, 100), (20, 1, 2, 'full_history', 'queued', 1, 100, 100)",
  ).run();
  writer.prepare(
    "INSERT INTO crawl_task_event (id, task_id, ts, kind, detail_json) VALUES (1, 10, 100, 'failure', '{\"type\":\"network\",\"reason\":\"timeout\"}')",
  ).run();

  const index = createOpenFailureIndex(reader);
  const cardsBefore = index.failureCards();
  const fpBefore = index.fingerprint();
  assert.equal(cardsBefore.size, 1);
  assert.equal(index.byArtist().get(1)?.length, 1);

  writer.prepare("UPDATE crawl_task SET status = 'running', updated_at = 200 WHERE id = 20").run();
  assert.equal(index.fingerprint(), fpBefore, 'unrelated running task must not invalidate failure fingerprint');
  assert.equal(index.failureCards(), cardsBefore, 'unrelated running task must reuse cached failureCards map');

  writer.prepare("UPDATE crawl_task SET status = 'done', updated_at = 300 WHERE id = 20").run();
  assert.equal(index.fingerprint(), fpBefore, 'unrelated done task must not invalidate failure fingerprint');
  assert.equal(index.failureCards(), cardsBefore, 'unrelated done task must reuse cached failureCards map');

  writer.prepare("UPDATE crawl_task SET status = 'failed_terminal', updated_at = 400 WHERE id = 10").run();
  assert.notEqual(index.fingerprint(), fpBefore, 'failed task status change must bump fingerprint');
  assert.equal(index.byArtist().get(1)?.[0]?.status, 'failed_terminal');

  const fpTerminal = index.fingerprint();
  writer.prepare("UPDATE crawl_task SET status = 'done', updated_at = 500 WHERE id = 10").run();
  assert.notEqual(index.fingerprint(), fpTerminal, 'failed task completing must bump fingerprint');
  assert.equal(index.failureCards().size, 0);
  assert.equal(index.byArtist().has(1), false);
});

test('createTaskDrain caps post-catalog in-flight active tasks instead of snowballing unboundedly', async (context) => {
  const { repository, rounds, scheduler, clock } = setupCrawl(context);
  const roundId = rounds.ensureStartupRound().id;
  for (let artistId = 1; artistId <= 25; artistId += 1) {
    repository.createTask({ roundId, artistId, tier: 1, scope: 'incremental', now: clock() });
  }
  const held = [];
  let activeCount = 0;
  let maxActive = 0;
  let releaseAll = false;
  const drain = createTaskDrain({
    repository,
    scheduler,
    waitingForPort: new Set(),
    siteCapacity: () => 1,
    publishing: { promoteSettledArtists() {} },
    isImportPending: () => false,
    accountsOf: (artistId) => [{ platform: 'D', accountUid: `d-${artistId}` }],
    async executeTask(task, _rescanId, _accounts, siteDone, _groups, job, siteStarted) {
      activeCount += 1;
      maxActive = Math.max(maxActive, activeCount);
      try {
        // 模拟目录抓取完成（onStart + onCatalogFetched -> siteDone），任务转入 postCatalog 等待封面/相似度落库。
        siteStarted?.('D');
        siteDone?.('D');
        if (!releaseAll) {
          const waiter = Promise.withResolvers();
          held.push(waiter);
          await waiter.promise;
        }
        job?.siteSettled?.('D');
        scheduler.complete(task.id);
      } finally {
        activeCount -= 1;
      }
    },
  });

  const promise = drain();
  for (let i = 0; i < 60; i += 1) await new Promise((r) => setImmediate(r));

  const peakBeforeRelease = maxActive;
  releaseAll = true;
  for (const w of held) w.resolve();
  await promise;

  assert.ok(
    peakBeforeRelease <= 12,
    `1-port site post-catalog active tasks must stay bounded (got ${peakBeforeRelease} out of 25)`,
  );
});

test('maintainWal escalates off-thread TRUNCATE busy_timeout to clear WAL past brief overlapping readers', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'r275-wal-escalate-'));
  const file = join(dir, 'test.db');
  const writer = openDatabase(file);
  const reader = openReader(file);
  const ac = new AbortController();
  t.after(async () => {
    ac.abort();
    await new Promise((r) => setTimeout(r, 50));
    try { reader.close(); } catch { /* ignore */ }
    try { writer.close(); } catch { /* ignore */ }
    try { rmSync(dir, { recursive: true, force: true }); } catch { /* ignore */ }
  });
  writer.exec('CREATE TABLE t (id INTEGER PRIMARY KEY, body TEXT)');
  const insert = writer.prepare('INSERT INTO t (body) VALUES (?)');
  const payload = 'x'.repeat(4096);
  writer.exec('BEGIN');
  for (let i = 0; i < 80; i += 1) insert.run(payload);
  writer.exec('COMMIT');

  const walBefore = statSync(`${file}-wal`).size;
  assert.ok(walBefore > 64 * 1024);

  let stopReaders = false;
  const readerLoop = (async () => {
    while (!stopReaders) {
      reader.exec('BEGIN');
      reader.prepare('SELECT COUNT(*) FROM t').get();
      await new Promise((r) => setTimeout(r, 250));
      reader.exec('ROLLBACK');
    }
  })();
  await new Promise((r) => setTimeout(r, 20));

  const seen = [];
  maintainWal(file, ac.signal, writer, {
    intervalMs: 40,
    highWalIntervalMs: 40,
    truncateThresholdBytes: 32 * 1024,
    busyTimeoutMs: 10,
    maxTruncateBusyTimeoutMs: 500,
    onCheckpoint: (info) => seen.push(info),
  });

  let walAfter = walBefore;
  for (let i = 0; i < 20; i += 1) {
    await new Promise((r) => setTimeout(r, 50));
    walAfter = statSync(`${file}-wal`, { throwIfNoEntry: false })?.size ?? 0;
    if (walAfter === 0) break;
  }
  stopReaders = true;
  await readerLoop;

  assert.equal(walAfter, 0, `WAL must truncate to 0 despite 250ms continuous readers (still ${walAfter} bytes)`);
  assert.ok(
    seen.some((s) => s.busyTimeoutMs > 10),
    `maintainWal must escalate off-thread TRUNCATE busyTimeoutMs after busy=1 (seen: ${JSON.stringify(seen)})`,
  );
});
