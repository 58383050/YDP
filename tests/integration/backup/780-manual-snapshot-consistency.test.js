// B07 M1 seq 780 (GM-247): 手动导出管理资料不打断后台任务，读取数据库一致性快照，导出时新变化待下次备份。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createBackupEnv, seedManagedData } from './_backup-fixture.js';
import { createBackup } from '../../../src/server/backup/create.js';

test('780 WAL 模式下手动导出期间并发写入成功且不阻塞，备份仅包含快照开始前已提交数据', async (t) => {
  const { backupDir, dbFile, db, trackCleanup } = await createBackupEnv(t);
  seedManagedData(db, { suffix: 'before' });

  // 第二连接模拟并发后台抓取/下载写入
  const writerDb = new DatabaseSync(dbFile);
  writerDb.exec('PRAGMA busy_timeout = 5000');
  trackCleanup(() => writerDb.close());

  let concurrentInserted = false;
  // 在真实读取连接进入已固定的快照后，通过第二条真实连接提交写入。
  const reader = {
    get isTransaction() { return db.isTransaction; },
    exec: (sql) => db.exec(sql),
    prepare(sql) {
      const statement = db.prepare(sql);
      // 只拦生成器读全库结构的那一条；其他系统表查询照常走真实语句。
      if (!sql.startsWith('SELECT type, name, sql FROM sqlite_master')) return statement;
      return {
        all() {
          const schema = statement.all();
          writerDb.prepare("INSERT INTO artist (source_names, status) VALUES ('{}', 'confirmed')").run();
          concurrentInserted = true;
          return schema;
        },
      };
    },
  };
  const res = createBackup({
    db: reader,
    backupDir,
    kind: 'manual',
    now: () => 1_700_000_000_000,
  });

  assert.equal(concurrentInserted, true, '导出期间后台并发写入成功、不被打断');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM artist').get().n, 2, '主库已包含并发新写入');

  const bkp = new DatabaseSync(res.file, { readOnly: true });
  trackCleanup(() => bkp.close());
  assert.equal(bkp.prepare('SELECT COUNT(*) AS n FROM artist').get().n, 1, '本次备份为一致快照，不含导出开始后的新变化');
});
