// B07 M1 seq 64 (G-CAND-70): 不额外对已保存日常自动备份定期后台只读健康复核；check 仅用户请求触发。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createBackup } from '../../../src/server/backup/create.js';
import { listBackups } from '../../../src/server/backup/list.js';
import { createDailyBackup } from '../../../src/server/backup/daily.js';

test('64 listBackups 与 daily 检查不后台复核旧备份完整性，不改动旧备份 mtime', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-64-'));
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  const old = createBackup({ db, backupDir: dir, kind: 'daily', now: () => 1_700_000_000_000 });
  const older = new DatabaseSync(old.file);
  const version = older.prepare('PRAGMA user_version').get().user_version - 1;
  older.exec(`ALTER TABLE library_config DROP COLUMN backup_dir_source;
    ALTER TABLE library_config DROP COLUMN package_root;
    PRAGMA user_version = ${version}`);
  older.prepare("UPDATE _backup_meta SET value = ? WHERE key = 'schema_version'").run(String(version));
  older.close();
  const mtimeBefore = fs.statSync(old.file).mtimeMs;

  const listed = listBackups({ backupDir: dir });
  assert.equal(listed.items.length, 1);
  assert.equal(listed.items[0].schemaVersion, version);

  let tickFn = null;
  let nowTs = 1_700_086_400_000;
  const errors = [];
  const daily = createDailyBackup({
    db,
    dataDir: dir,
    getBackupDir: () => dir,
    getDailyKeep: () => 7,
    now: () => nowTs,
    intervalFn: (fn) => {
      tickFn = fn;
      return { unref() {} };
    },
    fsOps: {
      ...fs,
      mkdtempSync() {
        assert.fail('定时检查无超额日备时不应为旧版备份创建兼容性校验副本');
      },
    },
    log: (error) => errors.push(error),
  });
  daily.start();
  nowTs += 900_000;
  tickFn();
  daily.stop();

  assert.deepEqual(errors, []);
  assert.equal(fs.statSync(old.file).mtimeMs, mtimeBefore, '旧备份 mtime 不变');
});
