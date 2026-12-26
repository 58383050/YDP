import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { setImmediate as yieldTurn } from 'node:timers/promises';
import { openDatabase } from '../../../src/server/db.js';
import { createCacheGovernor } from '../../../src/server/platform/cache-governor.js';

test('91 no wasted pages skips VACUUM and reclaiming pages leaves the event loop available', async context => {
  const dataDir = mkdtempSync(join(tmpdir(), 'r275-compress-'));
  const db = openDatabase(join(dataDir, 'db.sqlite'));
  context.after(() => {
    db.close();
    rmSync(dataDir, { recursive: true, force: true, maxRetries: 5 });
  });
  const governor = createCacheGovernor({ db, dataDir });
  const schema = () => db.prepare('PRAGMA schema_version').get().schema_version;
  db.exec('CREATE TABLE keep (id INTEGER PRIMARY KEY)');
  const before = schema();
  await governor.compress();
  assert.equal(schema(), before);
  db.exec('CREATE TABLE waste AS SELECT zeroblob(1000000); DROP TABLE waste');
  const job = governor.compress();
  assert.equal(await Promise.race([job.then(() => 'vacuum'), yieldTurn('tick')]), 'tick');
  await job;
  assert.equal(db.prepare('PRAGMA freelist_count').get().freelist_count, 0);
});

test('91 online maintenance leaves large live databases available even when pages are reclaimable', async context => {
  const dataDir = mkdtempSync(join(tmpdir(), 'r275-live-'));
  const db = openDatabase(join(dataDir, 'db.sqlite'));
  context.after(() => {
    db.close();
    rmSync(dataDir, { recursive: true, force: true, maxRetries: 5 });
  });
  const governor = createCacheGovernor({ db, dataDir });
  db.exec('CREATE TABLE keep AS SELECT zeroblob(5242880) AS bytes; CREATE TABLE waste AS SELECT zeroblob(6000000); DROP TABLE waste');
  const free = () => db.prepare('PRAGMA freelist_count').get().freelist_count;
  const before = free();
  assert.ok(before > 0);
  await governor.compress();
  assert.equal(free(), before, 'a worker VACUUM would still monopolize the writer lock');
  db.exec('INSERT INTO keep VALUES (zeroblob(524288))');
  assert.ok(free() < before, 'SQLite can reuse free pages directly');
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
});
