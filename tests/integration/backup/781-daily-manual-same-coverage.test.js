// B07 M1 seq 781 (GM-248): 自动每日管理数据备份与手动完整备份覆盖相同的所有元数据/关系，可单独完整恢复。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createBackupEnv, seedManagedData } from './_backup-fixture.js';
import { createBackup } from '../../../src/server/backup/create.js';
import { MANAGED_TABLES } from '../../../src/server/backup/format.js';
import { requestRestore, applyPendingRestore } from '../../../src/server/backup/restore.js';

test('781 daily 与 manual 使用同一生成器覆盖相同表清单/行数/dataHash，且均可单独完整恢复', (t) => {
  const { dataDir, backupDir, dbFile, db, trackCleanup } = createBackupEnv(t);
  seedManagedData(db, { suffix: 'same' });

  const dailyRes = createBackup({ db, backupDir, kind: 'daily', now: () => 1_700_000_000_000 });
  const manualRes = createBackup({ db, backupDir, kind: 'manual', now: () => 1_700_000_001_000 });

  assert.equal(dailyRes.meta.dataHash, manualRes.meta.dataHash);

  const bDaily = new DatabaseSync(dailyRes.file, { readOnly: true });
  const bManual = new DatabaseSync(manualRes.file, { readOnly: true });
  trackCleanup(() => { bDaily.close(); bManual.close(); });

  for (const tbl of MANAGED_TABLES) {
    const c1 = bDaily.prepare(`SELECT COUNT(*) AS n FROM ${tbl}`).get().n;
    const c2 = bManual.prepare(`SELECT COUNT(*) AS n FROM ${tbl}`).get().n;
    assert.equal(c1, c2, `${tbl} 行数必须一致`);
  }

  // 验证 daily 备份可单独完整恢复
  db.close();
  requestRestore({ file: dailyRes.file, dataDir, now: () => 1_700_000_002_000 });
  const applied = applyPendingRestore({ dataDir, dbFile, backupDir, now: () => 1_700_000_003_000 });
  assert.equal(applied.restored, true);
  const reopened = new DatabaseSync(dbFile, { readOnly: true });
  trackCleanup(() => reopened.close());
  assert.equal(reopened.prepare('SELECT COUNT(*) AS n FROM artist').get().n, 1);
  assert.equal(reopened.prepare('SELECT COUNT(*) AS n FROM crawl_work').get().n, 1);
});
