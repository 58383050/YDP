// B07 M1 seq 771 (GM-160): 日常自动备份失败仅记日志、不反复打扰。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createBackupEnv, seedManagedData } from './_backup-fixture.js';
import { createDailyBackup } from '../../../src/server/backup/daily.js';
import { listBackups } from '../../../src/server/backup/list.js';

test('771 daily 自动备份失败仅写日志，不抛异常、不推通知或打扰提示', async (t) => {
  const { dataDir, backupDir, db } = await createBackupEnv(t);
  seedManagedData(db);

  const logs = [];
  const scheduled = [];
  const fsOps = {
    ...fs,
    mkdirSync() {
      throw new Error('EACCES: permission denied');
    },
  };

  const daily = createDailyBackup({
    db,
    dataDir,
    getBackupDir: () => backupDir,
    getDailyKeep: () => 7,
    now: () => 1_700_000_000_000,
    log: (msg) => logs.push(msg),
    fsOps,
    scheduleFn: (fn, delayMs) => {
      scheduled.push({ fn, delayMs });
      return { unref() {} };
    },
    intervalFn: () => ({ unref() {} }),
  });
  t.after(() => daily.stop());

  assert.doesNotThrow(() => daily.start());
  assert.equal(logs.length, 1, '失败仅记录 1 条日志');
  assert.equal(scheduled.length, 1, '失败后排入后台重试');
  assert.equal(listBackups({ backupDir }).items.length, 0);
});

test('771 F13 log 自身抛错时仍隔离失败并正常调度后续退避重试', async (t) => {
  const { dataDir, backupDir, db } = await createBackupEnv(t);
  seedManagedData(db);

  let failuresRemaining = 2;
  const scheduled = [];
  const fsOps = {
    ...fs,
    mkdirSync(p, opts) {
      if (failuresRemaining > 0) {
        failuresRemaining -= 1;
        throw new Error('EACCES: disk temporarily busy');
      }
      return fs.mkdirSync(p, opts);
    },
  };

  const daily = createDailyBackup({
    db,
    dataDir,
    getBackupDir: () => backupDir,
    getDailyKeep: () => 7,
    now: () => 1_700_000_000_000,
    log: () => {
      throw new Error('SQLITE_FULL: log sink unavailable');
    },
    fsOps,
    scheduleFn: (fn, delayMs) => {
      scheduled.push({ fn, delayMs });
      return { unref() {} };
    },
    intervalFn: () => ({ unref() {} }),
  });
  t.after(() => daily.stop());

  assert.doesNotThrow(() => daily.start());
  assert.equal(scheduled.length, 1, '启动时 log 抛错后仍必须完成退避重试调度');
  const first = scheduled.shift();
  assert.equal(first.delayMs, 60_000);
  assert.doesNotThrow(first.fn);
  assert.equal(scheduled.length, 1, '定时回调内 log 抛错后仍应继续退避');
  assert.equal(scheduled[0].delayMs, 300_000);
  assert.equal(listBackups({ backupDir }).items.length, 0);

  assert.doesNotThrow(scheduled.shift().fn);
  const dailies = listBackups({ backupDir }).items.filter((i) => i.kind === 'daily');
  assert.equal(dailies.length, 1);
});
