import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { ensurePlatformSeeds } from '../../src/server/db.js';

export function historicalSchema(db, version) {
  const dir = new URL('../../src/server/db/migrations/', import.meta.url);
  for (const name of fs.readdirSync(dir).sort()) {
    if (!/^\d{3}_[a-z_]+\.sql$/.test(name) || Number(name.slice(0, 3)) > version) continue;
    db.exec(fs.readFileSync(new URL(name, dir), 'utf8'));
    if (name === '009_platform.sql') ensurePlatformSeeds(db);
    db.exec('PRAGMA user_version = ' + Number(name.slice(0, 3)));
  }
}

// 在独立文件中只保留该版本的列、索引和约束。原始逻辑备份保持不变。
export function legacyBackup(file) {
  const target = file.replace(/\.sqlite$/, '-v31.sqlite');
  const db = new DatabaseSync(target);
  try {
    historicalSchema(db, 31);
    db.prepare('ATTACH DATABASE ? AS current_backup').run(file);
    db.exec('BEGIN; PRAGMA defer_foreign_keys = ON;');
    const sourceTables = new Set(
      db.prepare("SELECT name FROM current_backup.sqlite_master WHERE type='table'").all().map((r) => r.name),
    );
    const tables = db.prepare("SELECT name FROM main.sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();
    for (const { name } of tables) {
      db.exec(`DELETE FROM main."${name}"`);
      if (!sourceTables.has(name)) continue;
      const columns = db.prepare('PRAGMA main.table_info(' + name + ')').all().map(c => '"' + c.name + '"').join(',');
      db.exec(`INSERT INTO main."${name}" (${columns}) SELECT ${columns} FROM current_backup."${name}"`);
    }
    db.exec(`CREATE TABLE _backup_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
      INSERT INTO main._backup_meta SELECT * FROM current_backup._backup_meta;
      UPDATE main._backup_meta SET value = '31' WHERE key = 'schema_version';
      COMMIT`);
    return target;
  } finally {
    db.close();
  }
}
