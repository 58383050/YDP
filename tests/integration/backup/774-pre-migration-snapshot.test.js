// B07 M1 seq 774 (GM-176): 管理数据迁移前进行安全快照，迁移失败整体回滚。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createBackupEnv, seedManagedData } from './_backup-fixture.js';
import { bootstrapDatabase } from '../../../src/server/db-bootstrap.js';

function getUserVersion(db) {
  return db.prepare('PRAGMA user_version').get().user_version;
}

test('774 存在待迁移版本时启动先生成 migration 原始快照，迁移抛错则整体回滚且库仍可开', async (t) => {
  const { dataDir, libraryRoot, backupDir, dbFile, db, trackCleanup } = await createBackupEnv(t);
  seedManagedData(db, { suffix: 'premig', libraryRoot, backupDir });
  const beforeVersion = getUserVersion(db);
  // 构造实际旧版布局，比较回滚前后的完整结构。
  db.exec('ALTER TABLE library_config DROP COLUMN backup_dir_source; ALTER TABLE library_config DROP COLUMN package_root');
  db.exec(`PRAGMA user_version = ${beforeVersion - 1}`);
  const readSchema = (conn) => conn.prepare("SELECT type, name, sql FROM sqlite_schema ORDER BY type, name").all();
  const beforeSchema = readSchema(db);
  const testVersion = beforeVersion - 1;
  db.close();

  const config = { dataDir, dbFile, libraryRoot };
  // 模拟多步迁移中途抛错（即使首句已写表，也必须整体回滚到快照）
  await assert.rejects(
    () =>
      bootstrapDatabase({
        config,
        now: () => 1_700_000_000_000,
        runMigrate: (d) => {
          d.exec('CREATE TABLE IF NOT EXISTS _partial_mig (x INT); PRAGMA user_version = 999;');
          throw new Error('injected_migration_failure');
        },
      }),
    /injected_migration_failure/,
  );

  // 已生成 kind=migration 原始快照
  const migFiles = fs.readdirSync(backupDir).filter((name) => name.endsWith('-migration.sqlite'));
  assert.equal(migFiles.length, 1);
  const snapshot = new DatabaseSync(`${backupDir}/${migFiles[0]}`, { readOnly: true });
  trackCleanup(() => snapshot.close());
  assert.equal(snapshot.prepare("SELECT value FROM _backup_meta WHERE key = 'kind'").get().value, 'migration');

  // 主库仍可打开，且 user_version 与表结构完整回滚到迁移前状态
  const reopened = new DatabaseSync(dbFile);
  reopened.exec('PRAGMA busy_timeout = 5000');
  trackCleanup(() => reopened.close());
  assert.equal(getUserVersion(reopened), testVersion, '迁移失败后 user_version 必须回退到迁移前');
  assert.deepEqual(readSchema(reopened), beforeSchema);
  const partialTable = reopened
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='_partial_mig'")
    .get();
  assert.equal(partialTable, undefined, '迁移失败后部分迁移产物必须整体回滚');
  // F07：回滚到主库时不得残留 _backup_meta，而备份目录中的 migration 快照保留 _backup_meta
  const metaOnLive = reopened
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='_backup_meta'")
    .get();
  assert.equal(metaOnLive, undefined, 'F07 回滚后业务主库不得残留 _backup_meta');
  assert.equal(reopened.prepare('SELECT COUNT(*) AS n FROM artist').get().n, 1);
});
