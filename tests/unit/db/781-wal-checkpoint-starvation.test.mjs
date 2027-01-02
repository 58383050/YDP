import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, withTransaction, enqueueWrite } from '../../../src/server/db.js';
import {
  checkpointWalStep,
  checkpointWalOnConnection,
  maintainWal,
  WAL_TRUNCATE_THRESHOLD_BYTES,
  WAL_CHECKPOINT_BUSY_TIMEOUT_MS,
  walBackpressureDelayMs,
} from '../../../src/server/db-lifecycle.js';

test('checkpointWalStep escalates to TRUNCATE when WAL exceeds threshold and shrinks the WAL file', (t) => {
  assert.ok(WAL_TRUNCATE_THRESHOLD_BYTES >= 64 * 1024 * 1024);
  assert.ok(WAL_CHECKPOINT_BUSY_TIMEOUT_MS >= 20 && WAL_CHECKPOINT_BUSY_TIMEOUT_MS <= 100);

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-wal-ckpt-'));
  const file = path.join(dir, 'test.db');
  const writer = openDatabase(file);
  t.after(() => {
    try { writer.close(); } catch {}
    fs.rmSync(dir, { recursive: true, force: true });
  });

  // Disable autocheckpoint on the writer to simulate a high-write burst outpacing PASSIVE.
  writer.exec('PRAGMA wal_autocheckpoint = 0');
  writer.exec('CREATE TABLE items (id INTEGER PRIMARY KEY, payload BLOB)');
  const insert = writer.prepare('INSERT INTO items (payload) VALUES (?)');
  const blob = Buffer.alloc(4096, 0xab);
  withTransaction(writer, () => {
    for (let i = 0; i < 80; i++) insert.run(blob);
  });

  const beforeSize = fs.statSync(file + '-wal').size;
  assert.ok(beforeSize > 256 * 1024, `expected WAL > 256KB before checkpoint, got ${beforeSize}`);

  const result = checkpointWalStep(file, {
    truncateThresholdBytes: 128 * 1024,
    busyTimeoutMs: 500,
  });

  const afterSize = fs.statSync(file + '-wal', { throwIfNoEntry: false })?.size ?? 0;
  assert.equal(result.mode, 'TRUNCATE');
  assert.equal(result.busy, 0);
  assert.ok(afterSize < beforeSize, `expected WAL to shrink from ${beforeSize}, got ${afterSize}`);
  assert.equal(afterSize, 0, 'TRUNCATE checkpoint should reset WAL file size to 0');
});

test('walBackpressureDelayMs returns backpressure delay when WAL exceeds threshold and pace delay otherwise', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-wal-bp-'));
  const file = path.join(dir, 'test.db');
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  assert.equal(walBackpressureDelayMs(file, { thresholdBytes: 1024, backpressureMs: 500, paceMs: 25 }), 25);

  fs.writeFileSync(file + '-wal', Buffer.alloc(512));
  assert.equal(walBackpressureDelayMs(file, { thresholdBytes: 1024, backpressureMs: 500, paceMs: 25 }), 25);

  fs.writeFileSync(file + '-wal', Buffer.alloc(2048));
  assert.equal(walBackpressureDelayMs(file, { thresholdBytes: 1024, backpressureMs: 500, paceMs: 25 }), 500);
});

test('checkpointWalOnConnection checkpoints and truncates on the writer connection without altering its busy_timeout', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-wal-conn-'));
  const file = path.join(dir, 'test.db');
  const writer = openDatabase(file);
  t.after(() => {
    try { writer.close(); } catch {}
    fs.rmSync(dir, { recursive: true, force: true });
  });

  writer.exec('PRAGMA busy_timeout = 5000');
  writer.exec('PRAGMA wal_autocheckpoint = 0');
  writer.exec('CREATE TABLE items (id INTEGER PRIMARY KEY, payload BLOB)');
  const insert = writer.prepare('INSERT INTO items (payload) VALUES (?)');
  const blob = Buffer.alloc(4096, 0xcd);
  withTransaction(writer, () => {
    for (let i = 0; i < 80; i++) insert.run(blob);
  });

  const beforeSize = fs.statSync(file + '-wal').size;
  assert.ok(beforeSize > 256 * 1024);

  const result = checkpointWalOnConnection(writer, file, {
    truncateThresholdBytes: 128 * 1024,
    busyTimeoutMs: 50,
  });

  assert.equal(result.mode, 'TRUNCATE');
  assert.equal(result.busy, 0);
  assert.equal(fs.statSync(file + '-wal', { throwIfNoEntry: false })?.size ?? 0, 0);
  assert.equal(writer.prepare('PRAGMA busy_timeout').get().timeout, 5000);
});

test('maintainWal disables main-thread autocheckpoint and runs coordinated TRUNCATE off the main thread', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-wal-worker-'));
  const file = path.join(dir, 'test.db');
  const writer = openDatabase(file);
  const ac = new AbortController();
  t.after(async () => {
    ac.abort();
    await new Promise((r) => setTimeout(r, 80));
    try { writer.close(); } catch {}
    fs.rmSync(dir, { recursive: true, force: true });
  });

  let mainThreadCheckpoints = 0;
  const origPrepare = writer.prepare.bind(writer);
  writer.prepare = (sql) => {
    if (String(sql).toLowerCase().includes('wal_checkpoint')) mainThreadCheckpoints += 1;
    return origPrepare(sql);
  };

  maintainWal(file, ac.signal, writer, {
    intervalMs: 40,
    highWalIntervalMs: 40,
    truncateThresholdBytes: 128 * 1024,
    busyTimeoutMs: 200,
  });

  assert.equal(
    writer.prepare('PRAGMA wal_autocheckpoint').get().wal_autocheckpoint,
    0,
    'maintainWal should disable main-thread wal_autocheckpoint so COMMIT does not block the event loop',
  );

  writer.exec('CREATE TABLE items (id INTEGER PRIMARY KEY, payload BLOB)');
  const insert = writer.prepare('INSERT INTO items (payload) VALUES (?)');
  const blob = Buffer.alloc(4096, 0xef);
  await enqueueWrite(writer, () => {
    for (let i = 0; i < 80; i++) insert.run(blob);
  });

  const beforeSize = fs.statSync(file + '-wal').size;
  assert.ok(beforeSize > 256 * 1024, `expected WAL > 256KB before off-thread checkpoint, got ${beforeSize}`);

  const deadline = Date.now() + 3000;
  let afterSize = beforeSize;
  while (Date.now() < deadline) {
    afterSize = fs.statSync(file + '-wal', { throwIfNoEntry: false })?.size ?? 0;
    if (afterSize === 0) break;
    await new Promise((r) => setTimeout(r, 40));
  }

  assert.equal(afterSize, 0, `expected off-thread worker checkpoint to truncate WAL to 0, got ${afterSize}`);
  assert.equal(mainThreadCheckpoints, 0, 'maintainWal must run wal_checkpoint in worker thread instead of blocking main thread');
});
