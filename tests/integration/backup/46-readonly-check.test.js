// B07 M1 seq 46 (G-CAND-51): 用户主动发起的管理数据备份文件独立只读完整性、结构与读取兼容性检查。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createBackupEnv, seedManagedData, sha256File, startTestServer } from './_backup-fixture.js';
import { createBackup } from '../../../src/server/backup/create.js';
import { checkBackup } from '../../../src/server/backup/check.js';
import { createBackupRoutes } from '../../../src/server/backup/routes.js';
import { BACKUP_META_TABLE } from '../../../src/server/backup/format.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');

function buildOldSchemaBackup(file, targetVersion = 21) {
  const migDir = path.join(ROOT, 'src/server/db/migrations');
  const files = fs
    .readdirSync(migDir)
    .filter((f) => /^\d{3}_[a-z_]+\.sql$/.test(f))
    .sort()
    .filter((f) => Number(f.slice(0, 3)) <= targetVersion);
  const db = new DatabaseSync(file);
  try {
    for (const f of files) {
      db.exec(fs.readFileSync(path.join(migDir, f), 'utf8'));
    }
    db.exec(`PRAGMA user_version = ${targetVersion}`);
    db.exec(`CREATE TABLE ${BACKUP_META_TABLE} (key TEXT PRIMARY KEY, value TEXT NOT NULL)`);
    const st = db.prepare(`INSERT INTO ${BACKUP_META_TABLE} (key, value) VALUES (?, ?)`);
    st.run('format_version', '1');
    st.run('kind', 'manual');
    st.run('created_at', '1700000000000');
    st.run('schema_version', String(targetVersion));
    st.run('data_hash', 'old_v21');
  } finally {
    db.close();
  }
}

test('46 单份只读检查：正常通过，损坏/缺表/缺真实读列/版本过新均报 problems，兼容旧版放行且主库不变', async (t) => {
  const { backupDir, dbFile, db, dataDir } = createBackupEnv(t);
  seedManagedData(db);
  const valid = createBackup({ db, backupDir, kind: 'manual', now: () => 1_700_000_000_000 });
  db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
  const liveHashBefore = sha256File(dbFile);

  const okRes = checkBackup({ file: valid.file });
  assert.equal(okRes.ok, true);
  assert.equal(okRes.readOnly, true);
  assert.equal(okRes.problems.length, 0);
  assert.ok(okRes.tables.artist >= 1);

  // 1) 损坏文件
  const corruptFile = path.join(backupDir, 'corrupt.sqlite');
  fs.writeFileSync(corruptFile, 'not-a-sqlite-file');
  const corruptRes = checkBackup({ file: corruptFile });
  assert.equal(corruptRes.ok, false);
  assert.ok(corruptRes.problems.length > 0);

  // 2) 缺必需表（含排除但被产品读取的结构表 source_adapter）
  const missingTblFile = path.join(backupDir, 'missing-table.sqlite');
  fs.copyFileSync(valid.file, missingTblFile);
  const bkpMissing = new DatabaseSync(missingTblFile);
  bkpMissing.exec('DROP TABLE source_adapter');
  bkpMissing.close();
  const missingRes = checkBackup({ file: missingTblFile });
  assert.equal(missingRes.ok, false);
  assert.ok(missingRes.problems.some((p) => p.code === 'missing_table' && p.detail === 'source_adapter'));

  // 3) F01 缺真实读取列（artist.source_names）必须拦截
  const missingColFile = path.join(backupDir, 'missing-col.sqlite');
  fs.copyFileSync(valid.file, missingColFile);
  const bkpMissingCol = new DatabaseSync(missingColFile);
  bkpMissingCol.exec('CREATE TABLE artist_new (id INTEGER PRIMARY KEY, status TEXT NOT NULL); INSERT INTO artist_new SELECT id, status FROM artist; DROP TABLE artist; ALTER TABLE artist_new RENAME TO artist;');
  bkpMissingCol.close();
  const missingColRes = checkBackup({ file: missingColFile });
  assert.equal(missingColRes.ok, false);
  assert.ok(missingColRes.problems.some((p) => p.code === 'missing_column' && p.detail === 'artist.source_names'));

  // 4) schema 版本高于当前代码
  const newerFile = path.join(backupDir, 'newer-schema.sqlite');
  fs.copyFileSync(valid.file, newerFile);
  const bkpNewer = new DatabaseSync(newerFile);
  bkpNewer.exec('PRAGMA user_version = 9999');
  bkpNewer.prepare("UPDATE _backup_meta SET value = '9999' WHERE key = 'schema_version'").run();
  bkpNewer.close();
  const newerRes = checkBackup({ file: newerFile });
  assert.equal(newerRes.ok, false);
  assert.ok(newerRes.problems.some((p) => p.code === 'schema_version_too_new'));

  // 5) F01 兼容旧版（v21）快照在临时副本上验证可升级后放行，原件字节不变
  const v21File = path.join(backupDir, 'v21-old.sqlite');
  buildOldSchemaBackup(v21File, 21);
  const v21HashBefore = sha256File(v21File);
  const v21Res = checkBackup({ file: v21File });
  assert.equal(v21Res.ok, true);
  assert.equal(sha256File(v21File), v21HashBefore);

  // HTTP 端点检查
  const routes = createBackupRoutes({
    db,
    dataDir,
    pathConfig: { status: () => ({ backupDir }) },
    clock: () => 1_700_000_005_000,
  });
  const base = await startTestServer(t, routes);
  const httpRes = await fetch(`${base}/api/backup/check`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ file: path.basename(valid.file) }),
  });
  assert.equal(httpRes.status, 200);
  const body = await httpRes.json();
  assert.equal(body.ok, true);
  assert.equal(body.readOnly, true);

  assert.equal(sha256File(dbFile), liveHashBefore, '只读校验绝不改写当前数据库');

  const checkVue = fs.readFileSync(path.join(ROOT, 'src/web/settings/CheckPanel.vue'), 'utf8');
  assert.match(checkVue, /不保证.*恢复成功/, 'CheckPanel 必须明示检查通过不保证未来任意环境恢复成功');
});
