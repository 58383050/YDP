import fs from 'node:fs';
import path from 'node:path';
import { backup, DatabaseSync } from 'node:sqlite';
import { getUserVersion } from '../db.js';
import { BACKUP_FORMAT_VERSION, BACKUP_META_TABLE, formatBackupFilename } from './format.js';

export async function snapshotBeforeMigration({ db, backupDir, now = Date.now, fsOps = fs }) {
  const ts = typeof now === 'function' ? now() : now;
  const resolvedDir = path.resolve(backupDir);
  fsOps.mkdirSync(resolvedDir, { recursive: true });
  const baseName = formatBackupFilename({ kind: 'migration', now: ts });
  const file = path.join(resolvedDir, baseName);
  const partFile = path.join(resolvedDir, `.part-${baseName}-${process.pid}`);

  let partDb = null;
  try {
    await backup(db, partFile, { rate: 256 });
    partDb = new DatabaseSync(partFile);
    partDb.exec('PRAGMA journal_mode = DELETE');
    const schemaVersion = getUserVersion(partDb);
    partDb.exec(`CREATE TABLE IF NOT EXISTS ${BACKUP_META_TABLE} (key TEXT PRIMARY KEY, value TEXT NOT NULL)`);
    const stmt = partDb.prepare(`INSERT OR REPLACE INTO ${BACKUP_META_TABLE} (key, value) VALUES (?, ?)`);
    stmt.run('format_version', String(BACKUP_FORMAT_VERSION));
    stmt.run('kind', 'migration');
    stmt.run('created_at', String(ts));
    stmt.run('schema_version', String(schemaVersion));
    stmt.run('data_hash', 'raw');
    partDb.close();
    partDb = null;
    const stat = fsOps.statSync(partFile);
    fsOps.renameSync(partFile, file);
    return { file, bytes: stat.size, schemaVersion };
  } catch (err) {
    if (partDb) {
      try { partDb.close(); } catch { /* ignore */ }
    }
    for (const suffix of ['', '-wal', '-shm', '-journal']) {
      try { fsOps.rmSync(partFile + suffix, { force: true }); } catch {}
    }
    throw err;
  }
}
