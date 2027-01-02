import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createBackupEnv, seedManagedData } from './_backup-fixture.js';
import { parseManagedBackupKeepDaily } from '../../../src/server/platform/ui-pref-catalog.js';
import { pruneBackups, STALE_PARTIAL_AGE_MS } from '../../../src/server/backup/retention.js';
import { createDailyBackup } from '../../../src/server/backup/daily.js';
import { createBackup } from '../../../src/server/backup/create.js';

test('783 default managed_backup_keep_daily is 1 (single-slot replacement)', () => {
  assert.equal(parseManagedBackupKeepDaily(null), 1);
  assert.equal(parseManagedBackupKeepDaily(undefined), 1);
});

test('783 pruneBackups removes stale orphan .part-* and *.partial files while keeping fresh in-progress .part-*', async (t) => {
  assert.ok(STALE_PARTIAL_AGE_MS >= 30 * 60 * 1000);
  const { backupDir, dataDir, db } = await createBackupEnv(t);
  seedManagedData(db);
  createBackup({ db, backupDir, kind: 'daily', now: () => 1_700_000_000_000 });
  createBackup({ db, backupDir, kind: 'daily', now: () => 1_700_000_010_000 });

  const stalePart = path.join(backupDir, '.part-20261221-093943-645-daily.sqlite-999999');
  const staleJournal = `${stalePart}-journal`;
  const staleLegacy = path.join(backupDir, 'daily-20261229.sqlite.partial');
  const freshPart = path.join(backupDir, '.part-active-daily.sqlite');
  for (const f of [stalePart, staleJournal, staleLegacy, freshPart]) {
    fs.writeFileSync(f, 'x');
  }
  const oldTime = new Date(Date.now() - STALE_PARTIAL_AGE_MS - 60_000);
  for (const f of [stalePart, staleJournal, staleLegacy]) {
    fs.utimesSync(f, oldTime, oldTime);
  }

  pruneBackups({ backupDir, dataDir });

  assert.equal(fs.existsSync(stalePart), false, 'stale .part-* must be removed');
  assert.equal(fs.existsSync(staleJournal), false, 'stale .part-*-journal must be removed');
  assert.equal(fs.existsSync(staleLegacy), false, 'stale *.partial must be removed');
  assert.equal(fs.existsSync(freshPart), true, 'fresh in-progress .part-* must be preserved');
  const remainingDailies = fs.readdirSync(backupDir).filter(f => !f.startsWith('.') && f.endsWith('-daily.sqlite'));
  assert.equal(remainingDailies.length, 1, 'default dailyKeep=1 keeps only the latest daily backup');
});

test('783 daily backup defers and schedules retry when WAL already exceeds maxWalBytes', async (t) => {
  const { db, backupDir, dataDir } = await createBackupEnv(t);
  seedManagedData(db);
  const walFile = `${db.location()}-wal`;
  fs.writeFileSync(walFile, Buffer.alloc(4096));

  let retryScheduled = false;
  const daily = createDailyBackup({
    db,
    dataDir,
    getBackupDir: () => backupDir,
    getDailyKeep: () => 1,
    maxWalBytes: 1024,
    scheduleFn: (fn, ms) => {
      retryScheduled = true;
      return { unref() {} };
    },
    intervalFn: () => ({ unref() {} }),
  });
  t.after(() => daily.stop());
  daily.start();

  assert.equal(retryScheduled, true, 'must defer and schedule retry when WAL > maxWalBytes');
  assert.equal(fs.readdirSync(backupDir).filter(f => f.endsWith('-daily.sqlite')).length, 0);
});

test('783 daily backup aborts and releases snapshot if WAL exceeds abortWalBytes mid-run', async (t) => {
  const { db, backupDir, dataDir } = await createBackupEnv(t);
  db.exec(`WITH RECURSIVE numbers(num) AS (VALUES(1) UNION ALL SELECT num+1 FROM numbers WHERE num<4000)
    INSERT INTO work(created_at) SELECT num FROM numbers`);
  const walFile = `${db.location()}-wal`;

  let retryScheduled = false;
  let steps = 0;
  const done = Promise.withResolvers();
  const daily = createDailyBackup({
    db,
    dataDir,
    getBackupDir: () => backupDir,
    getDailyKeep: () => 1,
    maxWalBytes: 64 * 1024 * 1024,
    abortWalBytes: 2048,
    yieldBackground: async () => {
      steps++;
      if (steps === 1) {
        // Simulate WAL surge while daily backup holds its read snapshot.
        db.exec('PRAGMA wal_autocheckpoint = 0');
        db.exec(`WITH RECURSIVE numbers(num) AS (VALUES(5001) UNION ALL SELECT num+1 FROM numbers WHERE num<5100)
          INSERT INTO work(created_at) SELECT num FROM numbers`);
        assert.ok(fs.statSync(walFile).size > 2048);
      }
      await new Promise(setImmediate);
    },
    scheduleFn: () => {
      retryScheduled = true;
      done.resolve();
      return { unref() {} };
    },
    intervalFn: () => ({ unref() {} }),
  });
  t.after(() => daily.stop());
  daily.start();

  await done.promise;
  assert.equal(retryScheduled, true, 'must abort and schedule retry when WAL exceeds abortWalBytes');
  assert.equal(fs.readdirSync(backupDir).filter(f => f.endsWith('-daily.sqlite')).length, 0);
  // Snapshot must be released so TRUNCATE checkpoint succeeds immediately.
  const ckpt = db.prepare('PRAGMA wal_checkpoint(TRUNCATE)').get();
  assert.equal(ckpt.busy, 0, 'aborted daily backup must have released its read snapshot');
});
