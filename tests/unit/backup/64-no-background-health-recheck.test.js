// B07 M1 seq 64 (G-CAND-70): 不额外对已保存日常自动备份定期后台只读健康复核；check 仅用户请求触发。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { startServer } from '../../helpers/server-contract.mjs';

test('64 列表查询与重启日备检查不后台复核旧备份完整性，不改动旧备份 mtime', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-64-' });
  const run = await srv.request('POST', '/api/backup/run', {});
  assert.equal(run.status, 200);

  const listBefore = await srv.request('GET', '/api/backup/list');
  assert.equal(listBefore.status, 200);
  const backupDir = listBefore.body.dir;
  const oldDailyPath = path.join(backupDir, '20200101-000000-000-daily.sqlite');
  fs.copyFileSync(run.body.file, oldDailyPath);

  // 制造一份旧 schema 版本日备，验证列表与启动日备调度不会迁移/重写/校验它。
  const older = new DatabaseSync(oldDailyPath);
  const currentVersion = older.prepare('PRAGMA user_version').get().user_version;
  const oldVersion = currentVersion - 1;
  older.exec(`ALTER TABLE library_config DROP COLUMN backup_dir_source;
    ALTER TABLE library_config DROP COLUMN package_root;
    PRAGMA user_version = ${oldVersion}`);
  older.prepare("UPDATE _backup_meta SET value = ? WHERE key = 'schema_version'").run(String(oldVersion));
  older.close();
  const mtimeBefore = fs.statSync(oldDailyPath).mtimeMs;

  const listed = await srv.request('GET', '/api/backup/list');
  assert.equal(listed.status, 200);
  const oldItem = listed.body.items.find((i) => i.name === '20200101-000000-000-daily.sqlite');
  assert.ok(oldItem, '旧日备应出现在列表中');
  assert.equal(oldItem.schemaVersion, oldVersion);

  await srv.restart();
  const listedAfter = await srv.request('GET', '/api/backup/list');
  assert.equal(listedAfter.status, 200);
  const oldAfter = listedAfter.body.items.find((i) => i.name === '20200101-000000-000-daily.sqlite');
  assert.ok(oldAfter);
  assert.equal(oldAfter.schemaVersion, oldVersion);
  assert.equal(fs.statSync(oldDailyPath).mtimeMs, mtimeBefore, '旧备份 mtime 不变');
  const partEntries = fs.readdirSync(backupDir).filter((n) => n.startsWith('.part-'));
  assert.deepEqual(partEntries, [], '不得残留后台校验临时文件');
});
