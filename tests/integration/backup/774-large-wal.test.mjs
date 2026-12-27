import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createBackupEnv } from './_backup-fixture.js';
import { snapshotBeforeMigration } from '../../../src/server/backup/pre-migration.js';
import { bootstrapDatabase } from '../../../src/server/db-bootstrap.js';

test('774 分页快照包含未 checkpoint 的 WAL 提交，保留 rowid 且独立可读', async (context) => {
  const { db, dbFile, backupDir, trackCleanup } = await createBackupEnv(context);
  const large = process.env.R275_TEST_LARGE_WAL === '1';
  const count = large ? 256 : 1;
  db.exec('CREATE TABLE payload(data BLOB); BEGIN');
  const insert = db.prepare('INSERT INTO payload VALUES(zeroblob(8388608))');
  for (let index = 0; index < count; index++) insert.run();
  db.exec(`COMMIT; PRAGMA wal_checkpoint(TRUNCATE); PRAGMA wal_autocheckpoint=0;
    INSERT INTO payload(rowid, data) VALUES(500, 123)`);
  assert.ok(fs.statSync(`${dbFile}-wal`).size > 0);
  if (large) context.diagnostic(`source=${fs.statSync(dbFile).size}`);
  else context.mock.method(db, 'serialize', () => assert.fail('不得整库序列化'));
  const result = await snapshotBeforeMigration({ db, backupDir });
  assert.equal(fs.readdirSync(backupDir).length, 1);
  const copy = new DatabaseSync(result.file, { readOnly: true });
  trackCleanup(() => copy.close());
  assert.equal(copy.prepare('PRAGMA quick_check').get().quick_check, 'ok');
  assert.equal(copy.prepare('PRAGMA journal_mode').get().journal_mode, 'delete');
  assert.equal(copy.prepare('SELECT data FROM payload WHERE rowid=500').get().data, 123);
  assert.equal(copy.prepare('SELECT sum(length(data)) AS bytes FROM payload WHERE rowid<500').get().bytes, count * 8388608);
  assert.equal(db.prepare('PRAGMA journal_mode').get().journal_mode, 'wal');
  if (large) context.diagnostic(`snapshot=${result.bytes} maxRSSKiB=${process.resourceUsage().maxRSS}`);
});

test('774 快照发布失败时中止迁移并清除临时文件', async (context) => {
  const { db, dataDir, libraryRoot, dbFile, backupDir } = await createBackupEnv(context);
  db.close();
  const runMigrate = context.mock.fn();
  const fsOps = { ...fs, renameSync() { throw new Error('publish_failed'); } };
  await assert.rejects(bootstrapDatabase({ config: { dataDir, libraryRoot, dbFile }, fsOps, runMigrate }), /publish_failed/);
  assert.equal(runMigrate.mock.callCount(), 0);
  assert.deepEqual(fs.readdirSync(backupDir), []);
});
