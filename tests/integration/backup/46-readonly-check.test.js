// B07 M1 seq 46 (G-CAND-51): 用户主动发起的管理数据备份文件独立只读完整性、结构与读取兼容性检查。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { startServer } from '../../helpers/server-contract.mjs';
import { buildOldSchemaBackup, seedManagedData, sha256File } from './_backup-fixture.js';

test('46 单份只读检查：正常通过，损坏/缺表/缺真实读列/版本过新均报 problems，兼容旧版放行且主库不变', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-bkp-46-' });
  const db = srv.openDb();
  seedManagedData(db, { libraryRoot: srv.libraryRoot, backupDir: path.join(srv.dir, 'library_backup') });
  db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
  db.close();

  const statusRes = await srv.request('GET', '/api/library/status');
  const backupDir = statusRes.body.status.backupDir;

  const runRes = await srv.request('POST', '/api/backup/run');
  assert.equal(runRes.status, 200, runRes.text);
  const valid = runRes.body;

  const checkDb = srv.openDb();
  checkDb.exec('PRAGMA wal_checkpoint(TRUNCATE)');
  checkDb.close();
  const liveHashBefore = sha256File(srv.dbFile);

  const checkFile = async (fileName) => {
    const res = await srv.request('POST', '/api/backup/check', { file: fileName });
    assert.equal(res.status, 200, res.text);
    return res.body;
  };

  const okRes = await checkFile(path.basename(valid.file));
  assert.equal(okRes.ok, true);
  assert.equal(okRes.readOnly, true);
  assert.equal(okRes.problems.length, 0);
  assert.ok(okRes.tables.artist >= 1);

  // 1) 损坏文件
  fs.writeFileSync(path.join(backupDir, 'corrupt.sqlite'), 'not-a-sqlite-file');
  const corruptRes = await checkFile('corrupt.sqlite');
  assert.equal(corruptRes.ok, false);
  assert.ok(corruptRes.problems.length > 0);

  // 2) 缺必需表（含排除但被产品读取的结构表 source_adapter）
  const missingTblFile = path.join(backupDir, 'missing-table.sqlite');
  fs.copyFileSync(valid.file, missingTblFile);
  const bkpMissing = new DatabaseSync(missingTblFile);
  bkpMissing.exec('DROP TABLE source_adapter');
  bkpMissing.close();
  const missingRes = await checkFile('missing-table.sqlite');
  assert.equal(missingRes.ok, false);
  assert.ok(missingRes.problems.some((p) => p.code === 'missing_table' && p.detail === 'source_adapter'));

  // 3) F01 缺真实读取列（artist.source_names）必须拦截
  const missingColFile = path.join(backupDir, 'missing-col.sqlite');
  fs.copyFileSync(valid.file, missingColFile);
  const bkpMissingCol = new DatabaseSync(missingColFile);
  bkpMissingCol.exec('CREATE TABLE artist_new (id INTEGER PRIMARY KEY, status TEXT NOT NULL); INSERT INTO artist_new SELECT id, status FROM artist; DROP TABLE artist; ALTER TABLE artist_new RENAME TO artist;');
  bkpMissingCol.close();
  const missingColRes = await checkFile('missing-col.sqlite');
  assert.equal(missingColRes.ok, false);
  assert.ok(missingColRes.problems.some((p) => p.code === 'missing_column' && p.detail === 'artist.source_names'));

  // 4) schema 版本高于当前代码
  const newerFile = path.join(backupDir, 'newer-schema.sqlite');
  fs.copyFileSync(valid.file, newerFile);
  const bkpNewer = new DatabaseSync(newerFile);
  bkpNewer.exec('PRAGMA user_version = 9999');
  bkpNewer.prepare("UPDATE _backup_meta SET value = '9999' WHERE key = 'schema_version'").run();
  bkpNewer.close();
  const newerRes = await checkFile('newer-schema.sqlite');
  assert.equal(newerRes.ok, false);
  assert.ok(newerRes.problems.some((p) => p.code === 'schema_version_too_new'));

  // 5) F01 兼容旧版（v21）快照在临时副本上验证可升级后放行，原件字节不变
  const v21File = path.join(backupDir, 'v21-old.sqlite');
  buildOldSchemaBackup(v21File, 21);
  const v21HashBefore = sha256File(v21File);
  const v21Res = await checkFile('v21-old.sqlite');
  assert.equal(v21Res.ok, true);
  assert.equal(sha256File(v21File), v21HashBefore);

  assert.equal(sha256File(srv.dbFile), liveHashBefore, '只读校验绝不改写当前数据库');
});
