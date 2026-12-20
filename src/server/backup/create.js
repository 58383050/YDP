// 单一备份生成器（seq 29/35/62/70/762/767/780/781）：
// 在一致读快照中把全表结构 + 过滤后受管表数据写入独立 .part- SQLite 文件并原子改名落盘。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { getUserVersion } from '../db.js';
import { finishSteps, finishStepsAsync, ROWS_PER_STEP } from './steps.js';
import {
  BACKUP_FORMAT_VERSION,
  BACKUP_KINDS,
  BACKUP_META_TABLE,
  MANAGED_TABLES,
  formatBackupFilename,
  iterateManagedRows,
  dataHashSteps,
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

function* copyRows(db, targetDb) {
  let processed = 0;
  for (const table of MANAGED_TABLES) {
    let statement;
    let columns;
    for (const row of iterateManagedRows(db, table)) {
      if (!statement) {
        columns = Object.keys(row);
        const placeholders = columns.map(() => '?').join(', ');
        statement = targetDb.prepare(`INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})`);
      }
      statement.run(...columns.map(column => row[column]));
      if (++processed % ROWS_PER_STEP === 0) yield;
    }
  }
}

function* fileDigest(file, fsOps) {
  const hash = crypto.createHash('sha256');
  const buffer = Buffer.allocUnsafe(1024 * 1024);
  const descriptor = fsOps.openSync(file, 'r');
  let bytes = 0;
  try {
    for (;;) {
      const size = fsOps.readSync(descriptor, buffer);
      if (!size) break;
      hash.update(buffer.subarray(0, size));
      bytes += size;
      if (size === buffer.length) yield;
    }
    return { bytes, sha256: hash.digest('hex') };
  } finally {
    fsOps.closeSync(descriptor);
  }
}

export function createBackup(options) {
  return finishSteps(backupSteps(options));
}

export function createBackupAsync(options) {
  const location = typeof options.db?.location === 'function' ? options.db.location() : null;
  if (!location) return finishStepsAsync(backupSteps({ ...options, yieldAfterPrepare: true }));
  const reader = new DatabaseSync(location, { readOnly: true });
  return finishStepsAsync(backupSteps({ ...options, db: reader, yieldAfterPrepare: true }))
    .finally(() => reader.close());
}

export function* backupSteps({
  db,
  previousHash,
  backupDir,
  kind = 'manual',
  now = Date.now,
  fsOps = fs,
  publish = (part, file) => fsOps.renameSync(part, file),
  yieldAfterPrepare = false,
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
    let schemaVersion;
    let dataHash;
    let file;

    // 在同一 DEFERRED 读事务内先执行 SELECT 固定 WAL 快照，再复制表行，不阻塞并发写（seq 780）。
    const startedTx = !db.isTransaction;
    if (startedTx) db.exec('BEGIN');
    try {
      schemaVersion = getUserVersion(db);
      dataHash = yield* dataHashSteps(db);
      if (previousHash === dataHash) return null;
      fsOps.mkdirSync(resolvedDir, { recursive: true });
      assertDiskSpace(resolvedDir, estimateRequiredBytes(db), fsOps);
      if (yieldAfterPrepare) yield;
      file = pickUniquePath(resolvedDir, formatBackupFilename({ kind, now: ts }), fsOps);
      partFile = path.join(resolvedDir, `.part-${path.basename(file)}-${process.pid}`);
      const ddlRows = db
        .prepare(
          "SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY CASE type WHEN 'table' THEN 1 WHEN 'index' THEN 2 WHEN 'trigger' THEN 3 ELSE 4 END, rowid",
        )
        .all();
      partDb = new DatabaseSync(partFile);
      partDb.exec('BEGIN IMMEDIATE');
      for (const ddl of ddlRows) {
        if (ddl.name === BACKUP_META_TABLE) continue;
        partDb.exec(ddl.sql);
      }
      yield* copyRows(db, partDb);
      partDb.exec(`CREATE TABLE ${BACKUP_META_TABLE} (key TEXT PRIMARY KEY, value TEXT NOT NULL)`);
      const metaStmt = partDb.prepare(`INSERT INTO ${BACKUP_META_TABLE} (key, value) VALUES (?, ?)`);
      metaStmt.run('format_version', String(BACKUP_FORMAT_VERSION));
      metaStmt.run('kind', kind);
      metaStmt.run('created_at', String(ts));
      metaStmt.run('schema_version', String(schemaVersion));
      metaStmt.run('data_hash', dataHash);
      partDb.exec(`PRAGMA user_version = ${schemaVersion}`);
      partDb.exec('COMMIT');
    } finally {
      if (startedTx) db.exec('ROLLBACK');
    }
    partDb.exec('PRAGMA journal_mode = DELETE');
    partDb.close();
    partDb = null;

    const digest = yield* fileDigest(partFile, fsOps);
    publish(partFile, file);
    partFile = null;

    return {
      file,
      ...digest,
      meta: {
        formatVersion: BACKUP_FORMAT_VERSION,
        kind,
        createdAt: ts,
        schemaVersion,
        dataHash,
      },
    };
  } catch (err) {
    if (err.code === 'backup_no_space') throw err;
    throw Object.assign(new Error('backup_write_failed'), {
      status: 500,
      code: 'backup_write_failed',
      cause: err,
    });
  } finally {
    if (partDb) {
      try { partDb.close(); } catch { /* ignore */ }
    }
    if (partFile) {
      try { fsOps.rmSync(partFile, { force: true }); } catch { /* ignore */ }
    }
  }
}
