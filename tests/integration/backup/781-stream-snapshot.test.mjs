import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createBackupEnv, seedManagedData, sha256File } from './_backup-fixture.js';
import { createBackup } from '../../../src/server/backup/create.js';
import { createDailyBackup } from '../../../src/server/backup/daily.js';
import { MANAGED_TABLES, selectManagedRows, computeDataHashFromDb, hashManagedData } from '../../../src/server/backup/format.js';

test('781 v1 整表 JSON 哈希与流式数据、文件摘要一致，保留调用方事务', async (context) => {
  const { db, backupDir } = await createBackupEnv(context);
  db.exec('BEGIN');
  seedManagedData(db, { suffix: '换行\n"🌟\\' });
  seedManagedData(db, { suffix: '二' });
  const rows = Object.fromEntries(MANAGED_TABLES.map(table => [table, selectManagedRows(db, table)]));
  const legacy = crypto.createHash('sha256');
  for (const table of Object.keys(rows).sort()) legacy.update(`${table}\0${JSON.stringify(rows[table])}\n`);
  const expected = legacy.digest('hex');
  assert.equal(hashManagedData(rows), expected);
  assert.equal(computeDataHashFromDb(db), expected);
  const result = createBackup({ db, backupDir, fsOps: {
    ...fs, readFileSync() { assert.fail('不得整文件读取'); },
  } });
  assert.equal(result.meta.dataHash, expected);
  assert.equal(result.sha256, sha256File(result.file));
  assert.equal(result.bytes, fs.statSync(result.file).size);
  assert.ok(db.isTransaction);
  db.exec('ROLLBACK');
});

test('781 previousHash 与当前摘要相同：直接跳过，不新增文件、不残留 .part 临时件', async (context) => {
  const { db, backupDir } = await createBackupEnv(context);
  seedManagedData(db, { suffix: 'unchanged' });
  const first = createBackup({ db, backupDir, kind: 'daily', now: () => 1_700_000_000_000 });
  const before = fs.readdirSync(backupDir).sort();

  const skipped = createBackup({
    db, backupDir, kind: 'daily', now: () => 1_700_000_001_000, previousHash: first.meta.dataHash,
  });
  assert.equal(skipped, null);
  assert.deepEqual(fs.readdirSync(backupDir).sort(), before);
  assert.equal(before.some(name => name.startsWith('.part-')), false);
});

test('781 日备让出主线程后主库可写，跨批快照和哈希排除新提交', async context => {
  const { db, backupDir, dataDir } = await createBackupEnv(context);
  db.exec(`WITH RECURSIVE numbers(num) AS (VALUES(1) UNION ALL SELECT num+1 FROM numbers WHERE num<5000)
    INSERT INTO work(created_at) SELECT num FROM numbers`);
  const before = computeDataHashFromDb(db);
  const published = Promise.withResolvers();
  const daily = createDailyBackup({
    db, dataDir, getBackupDir: () => backupDir, getDailyKeep: () => 7,
    log: published.reject,
    fsOps: { ...fs, renameSync(from, to) {
      fs.renameSync(from, to);
      if (to.endsWith('.sqlite')) published.resolve(to);
    } },
  });
  context.after(() => daily.stop());
  daily.start();
  assert.equal(db.isTransaction, false);
  db.exec('BEGIN IMMEDIATE; INSERT INTO work(created_at) VALUES (6000); COMMIT');
  const copy = new DatabaseSync(await published.promise, { readOnly: true });
  try {
    assert.equal(copy.prepare('SELECT COUNT(*) AS total FROM work').get().total, 5000);
    assert.equal(computeDataHashFromDb(copy), before);
    assert.equal(JSON.parse(fs.readFileSync(path.join(dataDir, 'daily-backup-state.json'))).lastSuccessDataHash, before);
    assert.notEqual(computeDataHashFromDb(db), before);
  } finally {
    copy.close();
  }
});

test('781 日备写入中停止释放快照、撤销临时文件，不占发布日', async context => {
  const { db, backupDir, dataDir } = await createBackupEnv(context);
  db.exec(`WITH RECURSIVE numbers(num) AS (VALUES(1) UNION ALL SELECT num+1 FROM numbers WHERE num<5000)
    INSERT INTO work(created_at) SELECT num FROM numbers`);
  const copying = Promise.withResolvers();
  const daily = createDailyBackup({
    db, dataDir, getBackupDir: () => backupDir, getDailyKeep: () => 7,
    log: copying.reject,
    fsOps: { ...fs, statfsSync(dir) { copying.resolve(); return fs.statfsSync(dir); } },
  });
  daily.start();
  await copying.promise;
  assert.ok(fs.readdirSync(backupDir).some(name => name.startsWith('.part-')));
  daily.stop();
  assert.deepEqual(fs.readdirSync(backupDir), []);
  assert.equal(fs.existsSync(path.join(dataDir, 'daily-backup-state.json')), false);
  assert.equal(db.prepare('PRAGMA wal_checkpoint(TRUNCATE)').get().busy, 0);
});
