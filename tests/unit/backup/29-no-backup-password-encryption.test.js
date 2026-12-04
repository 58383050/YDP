// B07 M1 seq 29 (G-CAND-34): 不新增单独的管理数据备份密码/口令加密功能，且备份排除凭据表。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createBackup } from '../../../src/server/backup/create.js';
import * as backupFormat from '../../../src/server/backup/format.js';
import * as restore from '../../../src/server/backup/restore.js';
import { createDailyBackup } from '../../../src/server/backup/daily.js';
import { createLibraryRepository } from '../../../src/server/library/repository.js';
import { createPathConfig } from '../../../src/server/library/path-config.js';
import { BACKUP_META_TABLE, MANAGED_TABLES } from '../../../src/server/backup/format.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('29 F08 备份格式、待恢复标记和每日调度只暴露有生产消费者的接口', () => {
  assert.equal('EXCLUDED_TABLES' in backupFormat, false);
  assert.equal('pendingMarkerPath' in restore, false);
  const db = openDatabase(':memory:');
  try {
    migrate(db);
    const daily = createDailyBackup({ db, dataDir: 'data', getBackupDir: () => 'library_backup', getDailyKeep: () => 7 });
    assert.deepEqual(Object.keys(daily).sort(), ['pruneExisting', 'start', 'stop']);
    const repository = createLibraryRepository(db);
    repository.ensureConfig('library', 'library_backup');
    // 包目录有生产消费者：GET /api/library/status 经 pathConfig.status() 出料。
    repository.setConfig({ package_root: 'packages' });
    const pathConfig = createPathConfig({ repo: repository, initialRoot: 'library' });
    assert.equal(pathConfig.status().packageRoot, 'packages');
  } finally {
    db.close();
  }
});

test('29 备份格式、生成文件与 UI 均无密码/口令加密字段，平台和端口凭据均排除', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-29-'));
  const db = openDatabase(':memory:');
  migrate(db);
  let bkp = null;
  t.after(() => {
    try { bkp?.close(); } catch { /* ignore */ }
    try { db.close(); } catch { /* ignore */ }
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });

  db.prepare(
    "INSERT INTO platform_account (platform, account_uid, platform_username, status, created_at) VALUES ('P', 'u1', 'user1', 'active', 1000)",
  ).run();
  db.prepare(
    "INSERT INTO platform_credential (account_id, cipher, iv, updated_at) VALUES (1, 'secret-cipher', 'iv-1', 1000)",
  ).run();
  db.prepare(
    "INSERT INTO port_account (port, account_uid, username, cipher, iv) VALUES (7911, 'u1', 'user1', 'port-cipher', 'iv-2')",
  ).run();

  const res = createBackup({ db, backupDir: dir, kind: 'manual', now: () => 1_700_000_000_000 });
  bkp = new DatabaseSync(res.file, { readOnly: true });

  for (const table of ['platform_credential', 'port_account']) {
    assert.equal(MANAGED_TABLES.includes(table), false);
    assert.equal(bkp.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n, 0);
  }

  const metaKeys = bkp.prepare(`SELECT key FROM ${BACKUP_META_TABLE}`).all().map((r) => r.key);
  for (const k of metaKeys) {
    assert.equal(/password|passphrase|encrypt|cipher/i.test(k), false, `_backup_meta 不得含加密键：${k}`);
  }

  for (const uiFile of [
    'src/web/settings/BackupPanel.vue',
    'src/web/settings/CheckPanel.vue',
    'src/web/settings/DiffPanel.vue',
    'src/web/settings/DataManagementPage.vue',
    'src/web/recovery/RecoveryGate.vue',
  ]) {
    const text = fs.readFileSync(path.join(ROOT, uiFile), 'utf8');
    assert.equal(/password|passphrase|encrypt|口令|密码加密/i.test(text), false, `${uiFile} 不得含备份口令/加密控件`);
  }
});
