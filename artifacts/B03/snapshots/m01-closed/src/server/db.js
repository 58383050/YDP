import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const migrationsDir = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  'db',
  'migrations',
);

export function openDatabase(dbPath) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  return new DatabaseSync(dbPath);
}

export function getUserVersion(db) {
  return Number(db.prepare('PRAGMA user_version').get().user_version);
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
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => /^\d{3}_[a-z_]+\.sql$/.test(f))
    .sort();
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
      db.exec(`PRAGMA user_version = ${version}`);
    });
  }
  return getUserVersion(db);
}
