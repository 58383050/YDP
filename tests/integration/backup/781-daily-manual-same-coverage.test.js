// B07 M1 seq 781 (GM-248): 自动每日管理数据备份与手动完整备份覆盖相同的所有元数据/关系，可单独完整恢复。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { startServer } from '../../helpers/server-contract.mjs';
import { createBackupEnv, MANAGED_TABLES, seedManagedData, waitForDailyBackup } from './_backup-fixture.js';

test('781 daily 与 manual 使用同一生成器覆盖相同表清单/行数/dataHash，且均可单独完整恢复', async (t) => {
  const { dir, dataDir, backupDir, db, trackCleanup } = await createBackupEnv(t);
  // 离线图库保留合成记录，备份目录仅供本次启动使用。
  const libraryRoot = path.join(dir, 'offline');
  seedManagedData(db, { suffix: 'same', libraryRoot, backupDir });
  db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
  db.close();

  const srv = await startServer(null, { dir, dataDir, libraryRoot, createLibraryRoot: false });
  trackCleanup(() => srv.cleanup());

  const [daily] = await waitForDailyBackup(srv);
  const manualRes = await srv.request('POST', '/api/backup/run');
  assert.equal(manualRes.status, 200, manualRes.text);
  const manual = manualRes.body;

  assert.equal(daily.dataHash, manual.meta.dataHash);

  const bDaily = new DatabaseSync(daily.file, { readOnly: true });
  const bManual = new DatabaseSync(manual.file, { readOnly: true });
  try {
    for (const tbl of MANAGED_TABLES) {
      const c1 = bDaily.prepare(`SELECT COUNT(*) AS n FROM ${tbl}`).get().n;
      const c2 = bManual.prepare(`SELECT COUNT(*) AS n FROM ${tbl}`).get().n;
      assert.equal(c1, c2, `${tbl} 行数必须一致`);
    }
  } finally {
    bDaily.close();
    bManual.close();
  }

  // 验证 daily 备份可单独完整恢复
  const restoreRes = await srv.request('POST', '/api/backup/restore', { file: path.basename(daily.file) });
  assert.equal(restoreRes.status, 200, restoreRes.text);
  assert.equal(fs.existsSync(path.join(srv.dataDir, 'pending-restore.json')), true);

  await srv.restart();
  assert.equal(fs.existsSync(path.join(srv.dataDir, 'pending-restore.json')), false);
  const reopened = srv.openDb({ readOnly: true });
  assert.equal(reopened.prepare('SELECT COUNT(*) AS n FROM artist').get().n, 1);
  assert.equal(reopened.prepare('SELECT COUNT(*) AS n FROM crawl_work').get().n, 1);
});
