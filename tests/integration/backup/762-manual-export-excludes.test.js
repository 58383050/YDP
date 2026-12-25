// B07 M1 seq 762 (GM-150): 手动导出管理资料不包含高清图片文件、可重建缓存和凭据，但保留管理记录。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { startServer } from '../../helpers/server-contract.mjs';
import { seedManagedData, writeBackupMeta } from './_backup-fixture.js';

test('762 手动导出排除凭据/缓存/日志/偏好且不读原图目录，完整保留管理记录与可下载字节，且禁止导出原始快照', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-bkp-762-' });
  const statusRes = await srv.request('GET', '/api/library/status');
  const backupDir = statusRes.body.status.backupDir;
  fs.mkdirSync(backupDir, { recursive: true });

  const db = srv.openDb();
  seedManagedData(db, { libraryRoot: srv.libraryRoot, backupDir });
  db.prepare(
    "INSERT INTO platform_account (platform, account_uid, platform_username, status, created_at) VALUES ('P', 'u1', 'user1', 'active', 1000)",
  ).run();
  db.prepare(
    "INSERT INTO platform_credential (account_id, cipher, iv, updated_at) VALUES (1, 'c1', 'iv1', 1000)",
  ).run();
  db.prepare("INSERT INTO ui_pref (key, value) VALUES ('waterfall_theme', 'dark')").run();
  db.prepare("INSERT INTO log_entry (ts, category, level, message) VALUES (1000, 'crawl', 'info', 'secret')").run();
  db.close();

  fs.mkdirSync(path.join(srv.dataDir, 'cover'), { recursive: true });
  fs.writeFileSync(path.join(srv.dataDir, 'cover', '1.jpg'), Buffer.from([1, 2, 3]));
  fs.mkdirSync(path.join(srv.libraryRoot, 'artist'), { recursive: true });
  fs.writeFileSync(path.join(srv.libraryRoot, 'artist', '1.png'), Buffer.from([4, 5, 6]));

  const runRes = await srv.request('POST', '/api/backup/run');
  assert.equal(runRes.status, 200, runRes.text);
  const runBody = runRes.body;
  const fileName = path.basename(runBody.file);

  const dlRes = await srv.request('GET', `/api/backup/file/${encodeURIComponent(fileName)}`);
  assert.equal(dlRes.status, 200);
  assert.equal(dlRes.buffer.length, runBody.bytes);

  const bkp = new DatabaseSync(runBody.file, { readOnly: true });
  try {
    assert.equal(bkp.prepare('SELECT COUNT(*) AS n FROM artist').get().n, 1);
    assert.equal(bkp.prepare('SELECT COUNT(*) AS n FROM work').get().n, 1);
    assert.equal(bkp.prepare('SELECT COUNT(*) AS n FROM local_file WHERE owned = 1').get().n, 1);
    assert.equal(bkp.prepare('SELECT COUNT(*) AS n FROM dpy_marker').get().n, 1);
    assert.equal(bkp.prepare('SELECT COUNT(*) AS n FROM platform_credential').get().n, 0);
    assert.equal(bkp.prepare('SELECT COUNT(*) AS n FROM platform_account').get().n, 0);
    assert.equal(bkp.prepare('SELECT COUNT(*) AS n FROM ui_pref').get().n, 0);
    assert.equal(bkp.prepare('SELECT COUNT(*) AS n FROM log_entry').get().n, 0);
  } finally {
    bkp.close();
  }

  // F03：含凭据的原始 migration 快照禁止通过导出下载端点下载
  const migName = '20260101-000005-000-migration.sqlite';
  const migFile = path.join(backupDir, migName);
  const liveDb = srv.openDb();
  liveDb.exec('PRAGMA wal_checkpoint(TRUNCATE)');
  liveDb.close();
  fs.copyFileSync(srv.dbFile, migFile);
  writeBackupMeta(migFile, { kind: 'migration', createdAt: 1_700_000_005_000 });

  const migDlRes = await srv.request('GET', `/api/backup/file/${encodeURIComponent(migName)}`);
  assert.equal(migDlRes.status, 403);
  assert.equal(migDlRes.body.error, 'raw_snapshot_export_forbidden');

  const rawRestoreName = 'raw-restore.sqlite';
  const rawRestore = new DatabaseSync(path.join(backupDir, rawRestoreName));
  rawRestore.exec("CREATE TABLE platform_credential (cipher TEXT); INSERT INTO platform_credential VALUES ('fixture')");
  rawRestore.close();
  const rawResponse = await srv.request('GET', `/api/backup/file/${rawRestoreName}`);
  assert.equal(rawResponse.status, 403);

  const listRes = await srv.request('GET', '/api/backup/list');
  assert.equal(listRes.status, 200);
  assert.equal('dailyStatus' in listRes.body, false, '列表仅返回生产界面消费的备份目录与记录');
  const eligibility = Object.fromEntries(listRes.body.items.map(({ name, downloadable }) => [name, downloadable]));
  assert.equal(eligibility[fileName], true);
  assert.equal(eligibility[migName], false);
  assert.equal(eligibility[rawRestoreName], false);
});
