// B07 M1 seq 773 (GM-169): 检测到数据库损坏时切入 recovery 模式供用户选择恢复，不自动选备份、不自动恢复；选择后下次启动替换并留 safety 文件。
import { test } from 'node:test';
import { once } from 'node:events';
import { spawnSync } from 'node:child_process';
import { legacyBackup } from '../_pre-045.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createBackupEnv, seedManagedData, sha256File } from './_backup-fixture.js';
import { createBackup } from '../../../src/server/backup/create.js';
import { applyPendingRestore, requestRestore } from '../../../src/server/backup/restore.js';
import { bootstrapDatabase } from '../../../src/server/db-bootstrap.js';
import { latestSchemaVersion } from '../../../src/server/db.js';
import { startRecoveryServer } from '../../../src/server/recovery/server.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');

function leaveCommittedWal(dbFile) {
  const child = spawnSync(process.execPath, ['-e', `
    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync(process.argv[1]);
    db.exec("PRAGMA journal_mode=WAL; PRAGMA wal_autocheckpoint=0; INSERT INTO artist(id,source_names,status) VALUES(123,'{}','confirmed')");
    process.exit(0);
  `, dbFile], { encoding: 'utf8' });
  assert.equal(child.status, 0, child.stderr);
  assert.ok(fs.statSync(dbFile + '-wal').size > 0);
}

test('773 F06 替换主库收到 EPERM 后仍可读取已提交但未 checkpoint 的 WAL 记录', (t) => {
  const { dataDir, backupDir, dbFile, db } = createBackupEnv(t);
  const backup = createBackup({ db, backupDir });
  db.close();
  leaveCommittedWal(dbFile);
  requestRestore({ dataDir, file: backup.file });
  const fsOps = {
    ...fs,
    renameSync(from, to) {
      if (to === dbFile) throw Object.assign(new Error('replace denied'), { code: 'EPERM' });
      fs.renameSync(from, to);
    },
  };
  assert.throws(
    () => applyPendingRestore({ dataDir, backupDir, dbFile, fsOps }),
    (err) => err.code === 'restore_copy_failed' && err.cause.code === 'EPERM',
  );
  const live = new DatabaseSync(dbFile, { readOnly: true });
  try {
    assert.equal(live.prepare('SELECT id FROM artist WHERE id=123').get()?.id, 123);
    assert.equal(fs.existsSync(path.join(dataDir, 'pending-restore.json')), false);
    assert.equal(fs.readdirSync(dataDir).some((name) => name.includes('.restore-part-')), false);
  } finally {
    live.close();
  }
});

test('773 R3-N01 损坏主库留有真实 WAL 时，预约备份仍可在启动时发布', async (t) => {
  const { dataDir, libraryRoot, backupDir, dbFile, db, trackCleanup } = createBackupEnv(t);
  const { artistId } = seedManagedData(db);
  const backup = createBackup({ db, backupDir });
  requestRestore({ dataDir, file: backup.file });
  db.close();
  leaveCommittedWal(dbFile);
  const wal = fs.readFileSync(dbFile + '-wal');
  const fd = fs.openSync(dbFile, 'r+');
  try { fs.writeSync(fd, Buffer.alloc(16, 0x3f), 0, 16, 0); } finally { fs.closeSync(fd); }

  const boot = await bootstrapDatabase({ config: { dataDir, dbFile, libraryRoot } });
  trackCleanup(() => boot.db?.close());
  assert.equal(boot.mode, 'normal');
  assert.deepEqual(boot.db.prepare('SELECT id FROM artist').all().map(({ id }) => id), [artistId]);
  assert.equal(fs.existsSync(path.join(dataDir, 'pending-restore.json')), false);
  const safety = fs.readdirSync(backupDir).find((name) => name.endsWith('-restore.sqlite'));
  assert.ok(safety);
  assert.deepEqual(fs.readFileSync(path.join(backupDir, safety + '-wal')), wal);
});

test('773 数据库损坏进入 recovery 模式；用户手动选择后登记 pending-restore，下次启动恢复并保留 safety 副本', async (t) => {
  const { dataDir, libraryRoot, backupDir, dbFile, db, trackCleanup } = createBackupEnv(t);
  seedManagedData(db, { suffix: 'recover_ok' });
  const bkp = createBackup({ db, backupDir, kind: 'manual', now: () => 1_700_000_000_000 });
  db.close();

  // 注入损坏主库文件
  fs.rmSync(`${dbFile}-wal`, { force: true });
  fs.rmSync(`${dbFile}-shm`, { force: true });
  fs.writeFileSync(dbFile, 'CORRUPTED_SQLITE_BYTES_FOR_773');

  const config = { dataDir, dbFile, libraryRoot, port: 0, host: '127.0.0.1' };
  const boot1 = await bootstrapDatabase({ config, now: () => 1_700_000_010_000 });
  assert.equal(boot1.mode, 'recovery');
  assert.equal(boot1.db, null);
  assert.equal(fs.existsSync(path.join(dataDir, 'pending-restore.json')), false, '损坏时不得自动恢复');

  const server = startRecoveryServer({ config, backupDir: boot1.backupDir });
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;

  const healthRes = await fetch(`${base}/api/health`);
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.status, 'db_corrupt');
  assert.equal(health.backups.length, 1);
  assert.equal(health.backups[0].file, bkp.file);
  assert.equal((await fetch(`${base}/api/backup/list`)).status, 404, '恢复监听只挂载恢复路由');

  // 未提供文件时拒绝 400
  const missingFileRes = await fetch(`${base}/api/recovery/restore`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ file: '' }),
  });
  assert.equal(missingFileRes.status, 400);

  // 用户手动选择有效备份申请恢复
  const reqRes = await fetch(`${base}/api/recovery/restore`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ file: bkp.file }),
  });
  assert.equal(reqRes.status, 200);
  const reqBody = await reqRes.json();
  assert.equal(reqBody.pending, true);
  assert.equal(reqBody.restartRequired, true);
  assert.equal(fs.existsSync(path.join(dataDir, 'pending-restore.json')), true);

  // 重复申请未重启前拒绝 409
  const dupRes = await fetch(`${base}/api/recovery/restore`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ file: bkp.file }),
  });
  assert.equal(dupRes.status, 409);

  // 模拟重启：bootstrapDatabase 执行 pending-restore，保留损坏库 safety 文件并恢复正常模式
  const boot2 = await bootstrapDatabase({ config, now: () => 1_700_000_020_000 });
  trackCleanup(() => boot2.db?.close());
  assert.equal(boot2.mode, 'normal');
  assert.equal(fs.existsSync(path.join(dataDir, 'pending-restore.json')), false);
  assert.equal(boot2.db.prepare('SELECT COUNT(*) AS n FROM artist').get().n, 1);
  const restoreFiles = fs.readdirSync(backupDir).filter((n) => n.includes('-restore'));
  assert.ok(restoreFiles.length >= 1, '恢复前必须保留原损坏库 safety 文件');

  const gateVue = fs.readFileSync(path.join(ROOT, 'src/web/recovery/RecoveryGate.vue'), 'utf8');
  assert.match(gateVue, /selectedFile:\s*''/, 'RecoveryGate 不得预选备份');
  assert.match(gateVue, /customPath/, 'RecoveryGate 必须支持手动输入备份路径');
});

test('773 F06 pending-restore 指向失效备份或 staging 校验失败时，不崩溃且安全进入 recovery 模式并保留主库', async (t) => {
  const { dataDir, libraryRoot, backupDir, dbFile, db } = createBackupEnv(t);
  seedManagedData(db, { suffix: 'f06_guard' });
  const bkp = createBackup({ db, backupDir, kind: 'manual', now: () => 1_700_000_000_000 });
  db.close();

  // Case 1: 主库损坏 + pending-restore 指向已删除的备份 -> bootstrapDatabase 不抛错，清理 marker 并进入 recovery
  const markerFile = path.join(dataDir, 'pending-restore.json');
  fs.writeFileSync(markerFile, JSON.stringify({ file: path.join(backupDir, 'deleted.sqlite') }));
  fs.rmSync(`${dbFile}-wal`, { force: true });
  fs.rmSync(`${dbFile}-shm`, { force: true });
  fs.writeFileSync(dbFile, 'CORRUPT_DB');

  const config = { dataDir, dbFile, libraryRoot };
  const boot = await bootstrapDatabase({ config, now: () => 1_700_000_030_000 });
  assert.equal(boot.mode, 'recovery');
  assert.equal(boot.db, null);
  assert.equal(fs.existsSync(markerFile), false, '失效 marker 应被清理');

  // Case 2: 真实种子写入在 staging 阶段失败，原库与备份字节均需保留。
  const brokenBackup = path.join(backupDir, 'tampered.sqlite');
  fs.copyFileSync(bkp.file, brokenBackup);
  const brokenDb = new DatabaseSync(brokenBackup);
  brokenDb.exec(`CREATE TRIGGER refuse_seed BEFORE INSERT ON source_adapter
    BEGIN SELECT RAISE(ABORT, 'seed write failed'); END`);
  brokenDb.close();
  const backupHash = sha256File(brokenBackup);
  fs.writeFileSync(markerFile, JSON.stringify({ file: brokenBackup }));
  fs.writeFileSync(dbFile, 'SENTINEL_BYTES');

  assert.throws(
    () => applyPendingRestore({ dataDir, dbFile, backupDir, now: () => 1_700_000_040_000 }),
    (err) => err.code === 'restore_copy_failed' && err.cause?.message === 'seed write failed',
  );
  assert.equal(fs.readFileSync(dbFile, 'utf8'), 'SENTINEL_BYTES', 'staging 失败不得覆盖目标主库');
  assert.equal(fs.existsSync(markerFile), false, '失败后应清理 marker');
  assert.equal(sha256File(brokenBackup), backupHash);
  const leftoverStages = fs.readdirSync(dataDir).filter((n) => n.includes('.restore-part-'));
  assert.equal(leftoverStages.length, 0, '失败后不得残留 staging 文件');
});

test('773 F06 真实 v31 恢复在替换主库前完成迁移，保留原备份/账号/端口记录并补齐 050/051 结构', (t) => {
  const { dataDir, backupDir, dbFile, db } = createBackupEnv(t);
  const { artistId, workId } = seedManagedData(db, { suffix: 'restore_v31' });
  const account = db.prepare('SELECT id, account_uid, first_full_done FROM account WHERE artist_id = ?').get(artistId);
  const library = db.prepare('SELECT library_root, backup_dir FROM library_config WHERE id = 1').get();
  const localFile = db.prepare('SELECT rel_path, content_key FROM local_file WHERE artist_id = ?').get(artistId);
  const source = db.prepare('SELECT source, source_pid FROM work_source WHERE work_id = ?').get(workId);
  const backup = createBackup({ db, backupDir });
  db.close();
  const file = legacyBackup(backup.file);
  const originalHash = sha256File(file);

  const legacy = new DatabaseSync(file, { readOnly: true });
  try {
    assert.equal(legacy.prepare('PRAGMA user_version').get().user_version, 31);
    assert.equal(legacy.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='site_port'").get(), undefined);
    assert.equal(legacy.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='port_account'").get(), undefined);
    const localColumns = legacy.prepare('SELECT name FROM pragma_table_info(?)').all('local_file').map(({ name }) => name);
    assert.equal(localColumns.includes('scan_stamp'), false, 'v31 真实结构尚无 050 列');
    const sourceColumns = legacy.prepare('SELECT name FROM pragma_table_info(?)').all('work_source').map(({ name }) => name);
    assert.deepEqual(
      sourceColumns.filter((name) => ['parent_id', 'has_children', 'image_count'].includes(name)),
      [],
      'v31 真实结构尚无 051 列',
    );
  } finally {
    legacy.close();
  }

  fs.writeFileSync(path.join(dataDir, 'pending-restore.json'), JSON.stringify({ file }));

  applyPendingRestore({ dataDir, backupDir, dbFile });
  const restored = new DatabaseSync(dbFile, { readOnly: true });
  try {
    assert.equal(restored.prepare('PRAGMA user_version').get().user_version, latestSchemaVersion());
    assert.equal(restored.prepare('SELECT COUNT(*) AS count FROM site_port').get().count, 0);
    assert.equal(restored.prepare("SELECT name FROM sqlite_master WHERE name = '_backup_meta'").get(), undefined);
    assert.ok(restored.prepare('SELECT 1 FROM source_adapter LIMIT 1').get());
    assert.deepEqual(
      { ...restored.prepare('SELECT id, account_uid, first_full_done FROM account WHERE artist_id = ?').get(artistId) },
      { ...account },
      '恢复保留真实账号 UID 与首次全量完成位',
    );
    assert.deepEqual(
      { ...restored.prepare('SELECT library_root, backup_dir, backup_dir_source, package_root FROM library_config WHERE id = 1').get() },
      { ...library, backup_dir_source: 'default', package_root: '' },
      '旧版图库/备份路径保留，032 新列取迁移真实默认值',
    );
    assert.deepEqual(
      { ...restored.prepare('SELECT rel_path, content_key FROM local_file WHERE artist_id = ?').get(artistId) },
      { ...localFile },
      '本地文件逻辑记录完整保留',
    );
    assert.deepEqual(
      { ...restored.prepare('SELECT source, source_pid FROM work_source WHERE work_id = ?').get(workId) },
      { ...source },
      '作品来源记录完整保留',
    );
    assert.equal(restored.prepare('SELECT scan_stamp FROM local_file WHERE artist_id = ?').get(artistId).scan_stamp, null);
    assert.deepEqual(
      { ...restored.prepare('SELECT parent_id, has_children, image_count FROM work_source WHERE work_id = ?').get(workId) },
      { parent_id: null, has_children: null, image_count: null },
      '050/051 新列在旧数据上可为空，不伪造站点事实',
    );
    assert.equal(restored.prepare('SELECT COUNT(*) AS n FROM port_account').get().n, 0, 'v31 无端口账号表，升级后为空表');
    assert.equal(sha256File(file), originalHash);
  } finally {
    restored.close();
  }
});
