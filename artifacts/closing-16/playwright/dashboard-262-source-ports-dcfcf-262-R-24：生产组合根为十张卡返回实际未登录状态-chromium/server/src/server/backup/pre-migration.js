// schema 迁移前原始快照（seq 774）：以 db.serialize() 保留迁移前原始数据库字节并登记 _backup_meta。
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { getUserVersion } from '../db.js';
import { BACKUP_FORMAT_VERSION, BACKUP_META_TABLE, formatBackupFilename } from './format.js';

export function snapshotBeforeMigration({ db, backupDir, now = Date.now, fsOps = fs }) {
  const ts = typeof now === 'function' ? now() : now;
  const resolvedDir = path.resolve(backupDir);
  fsOps.mkdirSync(resolvedDir, { recursive: true });
  const schemaVersion = getUserVersion(db);
  const raw = db.serialize();
  const baseName = formatBackupFilename({ kind: 'migration', now: ts });
  const file = path.join(resolvedDir, baseName);
  const partFile = path.join(resolvedDir, `.part-${baseName}-${process.pid}`);

  let partDb = null;
  try {
    fsOps.writeFileSync(partFile, raw);
    partDb = new DatabaseSync(partFile);
    partDb.exec(`CREATE TABLE IF NOT EXISTS ${BACKUP_META_TABLE} (key TEXT PRIMARY KEY, value TEXT NOT NULL)`);
    const stmt = partDb.prepare(`INSERT OR REPLACE INTO ${BACKUP_META_TABLE} (key, value) VALUES (?, ?)`);
    stmt.run('format_version', String(BACKUP_FORMAT_VERSION));
    stmt.run('kind', 'migration');
    stmt.run('created_at', String(ts));
    stmt.run('schema_version', String(schemaVersion));
    stmt.run('data_hash', 'raw');
    partDb.exec('PRAGMA journal_mode = DELETE');
    partDb.close();
    partDb = null;
    fsOps.renameSync(partFile, file);
    const stat = fsOps.statSync(file);
    return { file, bytes: stat.size, schemaVersion };
  } catch (err) {
    if (partDb) {
      try { partDb.close(); } catch { /* ignore */ }
    }
    try { fsOps.rmSync(partFile, { force: true }); } catch { /* ignore */ }
    throw err;
  }
}
