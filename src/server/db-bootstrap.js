// 数据库启动引导（seq 773/774）：待恢复替换、损坏检测（quick_check）、迁移前原始快照与失败整体回滚。
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { Worker, parentPort, workerData } from 'node:worker_threads';
import { getUserVersion, latestSchemaVersion, hasPendingMigrations, migrate, openDatabase, withReadSnapshot } from './db.js';
import { deriveBackupDir } from './library/backup-dir.js';
import { BACKUP_META_TABLE } from './backup/format.js';
import { applyPendingRestore } from './backup/restore.js';
import { snapshotBeforeMigration } from './backup/pre-migration.js';
import { consumeCleanExit } from './db-lifecycle.js';

function peekConfiguredBackupDir(dbFile, fallbackDir, fsOps) {
  if (!fsOps.existsSync(dbFile)) return fallbackDir;
  let probe = null;
  try {
    probe = new DatabaseSync(dbFile, { readOnly: true });
    const row = probe.prepare('SELECT backup_dir FROM library_config WHERE id = 1').get();
    return row?.backup_dir || fallbackDir;
  } catch {
    return fallbackDir;
  } finally {
    if (probe) {
      try { probe.close(); } catch { /* ignore */ }
    }
  }
}

function isQuickCheckOk(db) {
  try {
    const rows = db.prepare('PRAGMA quick_check').all();
    return rows.length === 1 && rows[0].quick_check === 'ok';
  } catch {
    return false;
  }
}

function rollbackDbFileFromSnapshot(dbFile, snapFile, fsOps) {
  fsOps.rmSync(`${dbFile}-wal`, { force: true });
  fsOps.rmSync(`${dbFile}-shm`, { force: true });
  fsOps.copyFileSync(snapFile, dbFile);
  // F07：迁移快照带 _backup_meta，回滚回业务主库时必须移除 _backup_meta 以保证结构完整回到迁移前状态。
  const restored = new DatabaseSync(dbFile);
  try {
    restored.exec(`DROP TABLE IF EXISTS ${BACKUP_META_TABLE}`);
    restored.exec('PRAGMA journal_mode = WAL');
  } finally {
    restored.close();
  }
}

if (workerData?.quickCheckFile) {
  // SQLite skips CHECK constraints on a read-only database handle.
  // Keep the verification transaction query-only on a normal connection.
  const reader = openDatabase(workerData.quickCheckFile);
  try {
    reader.exec('PRAGMA query_only = ON');
    withReadSnapshot(reader, () => {
      getUserVersion(reader);
      parentPort.postMessage('snapshot');
      if (!isQuickCheckOk(reader)) process.exitCode = 1;
    });
    if (!process.exitCode) {
      reader.exec('PRAGMA query_only = OFF');
      try { reader.exec('PRAGMA wal_checkpoint(PASSIVE)'); }
      catch (error) { console.error('Startup checkpoint failed', error); }
    }
  } finally {
    reader.close();
  }
}

function createSnapshotVerification(dbFile, onVerified) {
  let started = false;
  let resolveVerified;
  const verified = new Promise(resolve => { resolveVerified = resolve; });
  function start() {
    if (started) return verified;
    started = true;
    const worker = new Worker(new URL(import.meta.url), { workerData: { quickCheckFile: dbFile } });
    worker.on('error', error => console.error('Database check failed', error));
    worker.once('exit', code => {
      const ok = code === 0;
      if (ok && onVerified) {
        try { onVerified(); } catch { /* db may already be closed on shutdown */ }
      }
      resolveVerified(ok);
    });
    return verified;
  }
  return { verified, start };
}

export async function bootstrapDatabase({ config, now = Date.now, fsOps = fs, runMigrate = migrate, desktop = false }) {
  const clean = consumeCleanExit(config.dbFile);
  const fallbackDir = deriveBackupDir(config.libraryRoot);
  const backupDir = peekConfiguredBackupDir(config.dbFile, fallbackDir, fsOps);

  // F06：pending-restore 目标缺失或损坏时不得退出进程，交由下方损坏检测安全切入 recovery 模式。
  let restoreFailed = false;
  try {
    const restored = applyPendingRestore({ dataDir: config.dataDir, dbFile: config.dbFile, backupDir, now, fsOps });
    if (restored.restored) {
      desktop = false;
      console.log(`R275 已恢复备份: ${restored.from}${restored.safetyFile ? ` (safety=${restored.safetyFile})` : ''}`);
    }
  } catch (err) {
    restoreFailed = true;
    console.error('pending restore failed', err);
  }

  if (fsOps.existsSync(config.dbFile)) {
    let probe = null;
    try {
      probe = openDatabase(config.dbFile);
      if (desktop && !restoreFailed && runMigrate === migrate && getUserVersion(probe) === latestSchemaVersion()) {
        const checkpoint = probe.prepare('PRAGMA wal_autocheckpoint').get().wal_autocheckpoint;
        if (clean) {
          console.log('R275 database: clean restart');
          const verified = Promise.resolve(true);
          return { mode: 'normal', db: probe, backupDir, verified, startVerification: () => verified, checkpoint };
        }
        console.log('R275 database: 正在校验数据库');
        const verification = createSnapshotVerification(config.dbFile, () => {
          probe.exec(`PRAGMA wal_autocheckpoint = ${checkpoint}`);
        });
        probe.exec('PRAGMA wal_autocheckpoint = 0');
        return {
          mode: 'normal', db: probe, backupDir, verified: verification.verified,
          startVerification: verification.start, checkpoint,
        };
      }
      if (!isQuickCheckOk(probe)) {
        probe.close();
        return { mode: 'recovery', db: null, backupDir };
      }
      probe.close();
    } catch {
      if (probe) {
        try { probe.close(); } catch { /* ignore */ }
      }
      return { mode: 'recovery', db: null, backupDir };
    }
  } else if (restoreFailed) {
    return { mode: 'recovery', db: null, backupDir };
  }

  const db = openDatabase(config.dbFile);
  let snap;
  try {
    if (getUserVersion(db) > 0 && (hasPendingMigrations(db) || runMigrate !== migrate)) {
      const snapDir = peekConfiguredBackupDir(config.dbFile, fallbackDir, fsOps);
      snap = await snapshotBeforeMigration({ db, backupDir: snapDir, now, fsOps });
    }
    runMigrate(db);
  } catch (err) {
    try { db.close(); } catch {}
    if (snap) rollbackDbFileFromSnapshot(config.dbFile, snap.file, fsOps);
    throw err;
  }
  return { mode: 'normal', db };
}
