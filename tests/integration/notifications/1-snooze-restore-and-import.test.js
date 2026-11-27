// seq 1 服务端半区的跨批贯通（B07）：旧版主库的恢复前安全副本、v33 备份的导入预览与合并。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { openDatabase, migrate, getUserVersion } from '../../../src/server/db.js';
import { createBackup } from '../../../src/server/backup/create.js';
import { requestRestore, applyPendingRestore } from '../../../src/server/backup/restore.js';
import { planImport } from '../../../src/server/import/plan.js';
import { mergeImport } from '../../../src/server/import/merge.js';
import { createSnoozeRepository } from '../../../src/server/notifications/repository.js';

const MIGRATIONS = path.resolve(import.meta.dirname, '../../../src/server/db/migrations');

function workDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b08-backup-'));
  const handles = [];
  t.after(() => {
    for (const db of handles) {
      if (db.isOpen) db.close();
    }
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 6, retryDelay: 50 });
  });
  const open = (name) => {
    const db = openDatabase(path.join(dir, name));
    handles.push(db);
    return db;
  };
  return { dir, open };
}

// 只执行到 032 的真实迁移＝本批之前的主库（尚无暂缓表）。
function migrateToV32(db) {
  const files = fs.readdirSync(MIGRATIONS).filter((f) => /^\d{3}_[a-z_]+\.sql$/.test(f) && Number(f.slice(0, 3)) <= 32);
  for (const file of files.sort()) db.exec(fs.readFileSync(path.join(MIGRATIONS, file), 'utf8'));
  db.exec('PRAGMA user_version = 32');
}

const artists = (db) => db.prepare('SELECT COUNT(*) AS n FROM artist').get().n;
const snoozes = (db) => db.prepare('SELECT * FROM source_reminder_snooze').all();

test('B08-1 B07_TO_B08_RESTORE 对 v32 健康主库提交恢复：安全副本生成成功并完成替换', (t) => {
  const { dir, open } = workDir(t);
  const old = open('app.sqlite');
  migrateToV32(old);
  old.exec("INSERT INTO artist (status) VALUES ('confirmed')");
  const saved = createBackup({ db: old, backupDir: dir, kind: 'manual', now: () => 1_700_000_000_000 });
  old.exec("INSERT INTO artist (status) VALUES ('confirmed')");
  old.close();

  requestRestore({ file: saved.file, dataDir: dir, now: () => 1_700_000_001_000 });
  const result = applyPendingRestore({
    dataDir: dir, dbFile: path.join(dir, 'app.sqlite'), backupDir: dir, now: () => 1_700_000_002_000,
  });
  assert.equal(result.restored, true);
  const restored = open('app.sqlite');
  assert.equal(artists(restored), 1);
  assert.equal(getUserVersion(restored) >= 33, true);
  assert.deepEqual(snoozes(restored), []);

  const safety = new DatabaseSync(result.safetyFile, { readOnly: true });
  try {
    assert.equal(artists(safety), 2);
    assert.equal(getUserVersion(safety), 32);
  } finally {
    safety.close();
  }
});

test('B08-1 B08_BACKUP_IMPORT 备份中的暂缓记录进入预览并随单事务导入', (t) => {
  const { dir, open } = workDir(t);
  const source = open('source.sqlite');
  const target = open('target.sqlite');
  migrate(source);
  migrate(target);
  source.exec("INSERT INTO artist (status) VALUES ('confirmed')");
  createSnoozeRepository(source).upsert({ artistId: 1, platform: 'P', count: 2, until: 5_000 });
  const { file } = createBackup({ db: source, backupDir: dir, kind: 'manual' });

  const { rows, preview } = planImport({ db: target, file });
  assert.deepEqual(preview.conflicts, []);
  assert.deepEqual(preview.counts.source_reminder_snooze, { added: 1, merged: 0 });
  mergeImport(target, rows);
  const { artist_id: artistId } = snoozes(target)[0];
  const read = () => createSnoozeRepository(target).get(artistId, 'P');
  assert.deepEqual({ ...read() }, { count: 2, until: 5_000 });
});

test('B08-1 导入合并只前进：本机更靠后的暂缓不被较旧备份拉回', (t) => {
  const { dir, open } = workDir(t);
  const source = open('source.sqlite');
  migrate(source);
  source.exec(`INSERT INTO artist (id, status) VALUES (1, 'confirmed');
    INSERT INTO account (artist_id, platform, account_uid) VALUES (1, 'P', 'same')`);
  const target = open('target.sqlite');
  migrate(target);
  target.exec(`INSERT INTO artist (id, status) VALUES (1, 'confirmed');
    INSERT INTO account (artist_id, platform, account_uid) VALUES (1, 'P', 'same')`);
  createSnoozeRepository(source).upsert({ artistId: 1, platform: 'Y', count: 1, until: 9_000 });
  createSnoozeRepository(target).upsert({ artistId: 1, platform: 'Y', count: 3, until: 4_000 });
  const { file } = createBackup({ db: source, backupDir: dir, kind: 'manual' });

  const { rows, preview } = planImport({ db: target, file });
  assert.deepEqual(preview.counts.source_reminder_snooze, { added: 0, merged: 1 });
  mergeImport(target, rows);
  assert.equal(snoozes(target).length, 1);
  assert.deepEqual({ ...createSnoozeRepository(target).get(1, 'Y') }, { count: 3, until: 9_000 });
});
