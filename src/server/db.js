import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { sourcePriorityDefaults } from './platform/source-priority-defaults.js';

const migrationsDir = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  'db',
  'migrations',
);

export function openDatabase(dbPath) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  try {
    // 780：WAL 并发读快照 + 忙等超时，保证备份不长时间阻塞后台写。
    db.exec('PRAGMA busy_timeout = 5000');
    if (dbPath !== ':memory:') {
      db.exec('PRAGMA journal_mode = WAL');
      db.exec('PRAGMA journal_size_limit = 67108864');
      db.exec('PRAGMA synchronous = NORMAL');
      db.exec('PRAGMA cache_size = -65536');
      db.exec('PRAGMA temp_store = MEMORY');
    }
    return db;
  } catch (err) {
    try { db.close(); } catch { /* ignore */ }
    throw err;
  }
}

export function getUserVersion(db) {
  return Number(db.prepare('PRAGMA user_version').get().user_version);
}

function listMigrationFiles() {
  return fs
    .readdirSync(migrationsDir)
    .filter((f) => /^\d{3}_[a-z_]+\.sql$/.test(f))
    .sort();
}

export function latestSchemaVersion() {
  const files = listMigrationFiles();
  return files.length ? Number(files[files.length - 1].slice(0, 3)) : 0;
}

export function hasPendingMigrations(db) {
  return getUserVersion(db) < latestSchemaVersion();
}

// 初始化或恢复来源种子。适配器由 009 定义，固定顺序由来源域定义。
function seedSourcePriorities(db) {
  const insert = db.prepare('INSERT OR IGNORE INTO source_priority (dimension, source, position) VALUES (?, ?, ?)');
  for (const [dimension, order] of Object.entries(sourcePriorityDefaults)) {
    order.forEach((source, position) => insert.run(dimension, source, position));
  }
}

export function ensurePlatformSeeds(db) {
  seedSourcePriorities(db);
  const sql = fs.readFileSync(path.join(migrationsDir, '009_platform.sql'), 'utf8');
  for (const stmt of sql.split(';')) {
    const trimmed = stmt.trim();
    if (/^INSERT\s+INTO\s+source_/i.test(trimmed)) {
      db.exec(trimmed.replace(/^INSERT\s+INTO/i, 'INSERT OR IGNORE INTO'));
    }
  }
}

// §6.1：全仓唯一的事务实现。深度 0 用 BEGIN IMMEDIATE/COMMIT/ROLLBACK，
// 嵌套用 SAVEPOINT/RELEASE/ROLLBACK TO；迁移与复合写入共用这一套边界。
const depth = new WeakMap();
export function withTransaction(db, fn) {
  const d = depth.get(db) ?? 0;
  if (d === 0) db.exec('BEGIN IMMEDIATE');
  else db.exec(`SAVEPOINT sp_${d}`);
  depth.set(db, d + 1);
  try {
    const result = fn();
    if (d === 0) db.exec('COMMIT');
    else db.exec(`RELEASE sp_${d}`);
    return result;
  } catch (err) {
    if (d === 0) db.exec('ROLLBACK');
    else db.exec(`ROLLBACK TO sp_${d}; RELEASE sp_${d}`);
    throw err;
  } finally {
    depth.set(db, d);
  }
}

export function migrate(db) {
  const current = getUserVersion(db);
  const files = listMigrationFiles();
  const maxVersion = files.length ? Number(files[files.length - 1].slice(0, 3)) : 0;
  // S10：库比代码新时 fail-fast，避免静默跳过缺列。
  if (current > maxVersion) {
    throw new Error(`database version ${current} is newer than code ${maxVersion}`);
  }
  for (const file of files) {
    const version = Number(file.slice(0, 3));
    if (version <= current) continue;
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    withTransaction(db, () => {
      db.exec(sql);
      if (file === '009_platform.sql') seedSourcePriorities(db);
      db.exec(`PRAGMA user_version = ${version}`);
    });
  }
  return getUserVersion(db);
}
