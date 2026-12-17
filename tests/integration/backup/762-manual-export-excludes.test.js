// B07 M1 seq 762 (GM-150): 手动导出管理资料不包含高清图片文件、可重建缓存和凭据，但保留管理记录。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createBackupEnv, seedManagedData, startTestServer } from './_backup-fixture.js';
import { createBackupRoutes } from '../../../src/server/backup/routes.js';
import { snapshotBeforeMigration } from '../../../src/server/backup/pre-migration.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('762 手动导出排除凭据/缓存/日志/偏好且不读原图目录，完整保留管理记录与可下载字节，且禁止导出原始快照', async (t) => {
  const { backupDir, dataDir, libraryRoot, db, trackCleanup } = createBackupEnv(t);
  seedManagedData(db);

  // 写入应当被排除的凭据、偏好、日志与原图文件
  db.prepare(
    "INSERT INTO platform_account (platform, account_uid, platform_username, status, created_at) VALUES ('P', 'u1', 'user1', 'active', 1000)",
  ).run();
  db.prepare(
    "INSERT INTO platform_credential (account_id, cipher, iv, updated_at) VALUES (1, 'c1', 'iv1', 1000)",
  ).run();
  db.prepare("INSERT INTO ui_pref (key, value) VALUES ('waterfall_theme', 'dark')").run();
  db.prepare("INSERT INTO log_entry (ts, category, level, message) VALUES (1000, 'crawl', 'info', 'secret')").run();

  fs.mkdirSync(path.join(dataDir, 'cover'), { recursive: true });
  fs.writeFileSync(path.join(dataDir, 'cover', '1.jpg'), Buffer.from([1, 2, 3]));
  fs.mkdirSync(path.join(libraryRoot, 'artist'), { recursive: true });
  fs.writeFileSync(path.join(libraryRoot, 'artist', '1.png'), Buffer.from([4, 5, 6]));

  const routes = createBackupRoutes({
    db,
    dataDir,
    pathConfig: { status: () => ({ backupDir }) },
    clock: () => 1_700_000_000_000,
  });
  const base = await startTestServer(t, routes);

  const runRes = await fetch(`${base}/api/backup/run`, { method: 'POST' });
  assert.equal(runRes.status, 200);
  const runBody = await runRes.json();
  const fileName = path.basename(runBody.file);

  const dlRes = await fetch(`${base}/api/backup/file/${encodeURIComponent(fileName)}`);
  assert.equal(dlRes.status, 200);
  const bytes = Buffer.from(await dlRes.arrayBuffer());
  assert.equal(bytes.length, runBody.bytes);

  const bkp = new DatabaseSync(runBody.file, { readOnly: true });
  trackCleanup(() => bkp.close());

  assert.equal(bkp.prepare('SELECT COUNT(*) AS n FROM artist').get().n, 1);
  assert.equal(bkp.prepare('SELECT COUNT(*) AS n FROM work').get().n, 1);
  assert.equal(bkp.prepare('SELECT COUNT(*) AS n FROM local_file WHERE owned = 1').get().n, 1);
  assert.equal(bkp.prepare('SELECT COUNT(*) AS n FROM dpy_marker').get().n, 1);
  assert.equal(bkp.prepare('SELECT COUNT(*) AS n FROM platform_credential').get().n, 0);
  assert.equal(bkp.prepare('SELECT COUNT(*) AS n FROM platform_account').get().n, 0);
  assert.equal(bkp.prepare('SELECT COUNT(*) AS n FROM ui_pref').get().n, 0);
  assert.equal(bkp.prepare('SELECT COUNT(*) AS n FROM log_entry').get().n, 0);

  // F03：含凭据的原始 migration 快照禁止通过导出下载端点与前端导出按钮下载
  const migSnap = await snapshotBeforeMigration({ db, backupDir, now: () => 1_700_000_005_000 });
  const migDlRes = await fetch(`${base}/api/backup/file/${encodeURIComponent(path.basename(migSnap.file))}`);
  assert.equal(migDlRes.status, 403);
  const migErr = await migDlRes.json();
  assert.equal(migErr.error, 'raw_snapshot_export_forbidden');

  const rawRestoreName = 'raw-restore.sqlite';
  const rawRestore = new DatabaseSync(path.join(backupDir, rawRestoreName));
  rawRestore.exec("CREATE TABLE platform_credential (cipher TEXT); INSERT INTO platform_credential VALUES ('fixture')");
  rawRestore.close();
  const rawResponse = await fetch(`${base}/api/backup/file/${rawRestoreName}`);
  assert.equal(rawResponse.status, 403);
  await rawResponse.json();

  const listResponse = await fetch(`${base}/api/backup/list`);
  const list = await listResponse.json();
  assert.equal('dailyStatus' in list, false, '列表仅返回生产界面消费的备份目录与记录');
  const { items } = list;
  const eligibility = Object.fromEntries(items.map(({ name, downloadable }) => [name, downloadable]));
  assert.equal(eligibility[fileName], true);
  assert.equal(eligibility[path.basename(migSnap.file)], false);
  assert.equal(eligibility[rawRestoreName], false);
  const panelVue = fs.readFileSync(path.join(ROOT, 'src/web/settings/BackupPanel.vue'), 'utf8');
  assert.match(panelVue, /v-if="item\.downloadable"/);
});
