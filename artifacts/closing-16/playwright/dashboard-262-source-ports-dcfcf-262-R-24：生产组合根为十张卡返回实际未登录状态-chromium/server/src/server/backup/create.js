// 单一备份生成器（seq 29/35/62/70/762/767/780/781）：
// 在一致读快照中把全表结构 + 过滤后受管表数据写入独立 .part- SQLite 文件并原子改名落盘。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { getUserVersion } from '../db.js';
import {
  BACKUP_FORMAT_VERSION,
  BACKUP_KINDS,
  BACKUP_META_TABLE,
  MANAGED_TABLES,
  formatBackupFilename,
  selectManagedRows,
  hashManagedData,
} from './format.js';

function pickUniquePath(backupDir, baseName, fsOps) {
  const direct = path.join(backupDir, baseName);
  if (!fsOps.existsSync(direct)) return direct;
  const stem = baseName.slice(0, -'.sqlite'.length);
  for (let i = 1; i < 1000; i += 1) {
    const candidate = path.join(backupDir, `${stem}-${i}.sqlite`);
    if (!fsOps.existsSync(candidate)) return candidate;
  }
  return path.join(backupDir, `${stem}-${Date.now()}.sqlite`);
}

function estimateRequiredBytes(db) {
  const pageCount = Number(db.prepare('PRAGMA page_count').get().page_count ?? 1);
  const pageSize = Number(db.prepare('PRAGMA page_size').get().page_size ?? 4096);
  return Math.max(4096, pageCount * pageSize);
}

function assertDiskSpace(backupDir, neededBytes, fsOps) {
  if (typeof fsOps.statfsSync === 'function') {
    const st = fsOps.statfsSync(backupDir);
    const avail = Number(st.bavail) * Number(st.bsize);
    if (Number.isFinite(avail) && avail < neededBytes) {
      throw Object.assign(new Error('backup_no_space'), { status: 507, code: 'backup_no_space' });
    }
  }
}

function insertRows(targetDb, table, rows) {
  if (rows.length === 0) return;
  const cols = Object.keys(rows[0]);
  const placeholders = cols.map(() => '?').join(', ');
  const stmt = targetDb.prepare(`INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})`);
  for (const row of rows) {
    stmt.run(...cols.map((c) => row[c]));
  }
}

export function createBackup({
  db,
  backupDir,
  kind = 'manual',
  now = Date.now,
  fsOps = fs,
  publish = (part, file) => fsOps.renameSync(part, file),
}) {
  if (!BACKUP_KINDS.includes(kind)) {
    throw Object.assign(new Error('invalid_backup_kind'), { status: 400, code: 'invalid_backup_kind' });
  }
  if (typeof backupDir !== 'string' || backupDir.trim() === '') {
    throw Object.assign(new Error('backup_dir_unavailable'), { status: 400, code: 'backup_dir_unavailable' });
  }
  const ts = typeof now === 'function' ? now() : now;
  const resolvedDir = path.resolve(backupDir);
  let partFile = null;
  let partDb = null;

  try {
    fsOps.mkdirSync(resolvedDir, { recursive: true });
    assertDiskSpace(resolvedDir, estimateRequiredBytes(db), fsOps);
    const file = pickUniquePath(resolvedDir, formatBackupFilename({ kind, now: ts }), fsOps);
    partFile = path.join(resolvedDir, `.part-${path.basename(file)}-${process.pid}`);

    let schemaVersion = 0;
    let ddlRows = [];
    const rowsByTable = {};

    // 在同一 DEFERRED 读事务内先执行 SELECT 固定 WAL 快照，再复制表行，不阻塞并发写（seq 780）。
    const startedTx = !db.isTransaction;
    if (startedTx) db.exec('BEGIN');
    try {
      schemaVersion = getUserVersion(db);
      ddlRows = db
        .prepare(
          "SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY CASE type WHEN 'table' THEN 1 WHEN 'index' THEN 2 WHEN 'trigger' THEN 3 ELSE 4 END, rowid",
        )
        .all();
      for (const table of MANAGED_TABLES) {
        rowsByTable[table] = selectManagedRows(db, table);
      }
    } finally {
      if (startedTx) db.exec('ROLLBACK');
    }

    const dataHash = hashManagedData(rowsByTable);
    partDb = new DatabaseSync(partFile);
    partDb.exec('BEGIN IMMEDIATE');
    try {
      for (const ddl of ddlRows) {
        if (ddl.name === BACKUP_META_TABLE) continue;
        partDb.exec(ddl.sql);
      }
      for (const table of MANAGED_TABLES) {
        insertRows(partDb, table, rowsByTable[table]);
      }
      partDb.exec(`CREATE TABLE ${BACKUP_META_TABLE} (key TEXT PRIMARY KEY, value TEXT NOT NULL)`);
      const metaStmt = partDb.prepare(`INSERT INTO ${BACKUP_META_TABLE} (key, value) VALUES (?, ?)`);
      metaStmt.run('format_version', String(BACKUP_FORMAT_VERSION));
      metaStmt.run('kind', kind);
      metaStmt.run('created_at', String(ts));
      metaStmt.run('schema_version', String(schemaVersion));
      metaStmt.run('data_hash', dataHash);
      partDb.exec(`PRAGMA user_version = ${schemaVersion}`);
      partDb.exec('COMMIT');
    } catch (err) {
      partDb.exec('ROLLBACK');
      throw err;
    }
    partDb.exec('PRAGMA journal_mode = DELETE');
    partDb.close();
    partDb = null;

    const raw = fsOps.readFileSync(partFile);
    publish(partFile, file);
    partFile = null;

    const sha256 = crypto.createHash('sha256').update(raw).digest('hex');
    return {
      file,
      bytes: raw.length,
      sha256,
      meta: {
        formatVersion: BACKUP_FORMAT_VERSION,
        kind,
        createdAt: ts,
        schemaVersion,
        dataHash,
      },
    };
  } catch (err) {
    if (partDb) {
      try { partDb.close(); } catch { /* ignore */ }
    }
    if (partFile) {
      try { fsOps.rmSync(partFile, { force: true }); } catch { /* ignore */ }
    }
    if (err.code === 'backup_no_space') throw err;
    throw Object.assign(new Error('backup_write_failed'), {
      status: 500,
      code: 'backup_write_failed',
      cause: err,
    });
  }
}
