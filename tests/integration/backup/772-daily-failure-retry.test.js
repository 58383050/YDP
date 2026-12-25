// B07 M1 seq 772 (GM-161): 当天自动备份失败可后台继续尝试直到成功，仍保持每日成功备份不超过一次。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createBackupEnv, seedManagedData } from './_backup-fixture.js';
import { createDailyBackup } from '../../../src/server/backup/daily.js';
import { listBackups } from '../../../src/server/backup/list.js';

test('772 当天失败 2 次后后台退避重试成功，且当日成功备份总数恰为 1 份', async (t) => {
  const { backupDir, dataDir, db } = await createBackupEnv(t);
  seedManagedData(db);

  let failRemaining = 2;
  const scheduled = [];
  const fsOps = {
    ...fs,
    mkdirSync(p, opts) {
      if (failRemaining > 0) {
        failRemaining -= 1;
        throw new Error('transient_disk_error');
      }
      return fs.mkdirSync(p, opts);
    },
  };

  let clock = 1_700_006_400_000;
  let tick = null;
  const daily = createDailyBackup({
    db,
    dataDir,
    getBackupDir: () => backupDir,
    getDailyKeep: () => 7,
    now: () => clock,
    log: () => {},
    fsOps,
    scheduleFn: (fn, delayMs) => {
      scheduled.push({ fn, delayMs });
      return { unref() {} };
    },
    intervalFn: (fn) => {
      tick = fn;
      return { unref() {} };
    },
  });
  t.after(() => daily.stop());

  // 第 1 次失败并登记重试
  daily.start();
  assert.equal(listBackups({ backupDir }).items.filter((i) => i.kind === 'daily').length, 0);
  assert.equal(scheduled.length, 1);

  // 触发第 1 次重试 -> 第 2 次失败并继续登记重试
  clock += 60_000;
  scheduled.shift().fn();
  assert.equal(listBackups({ backupDir }).items.filter((i) => i.kind === 'daily').length, 0);
  assert.equal(scheduled.length, 1);

  // 触发第 2 次重试 -> 成功
  clock += 300_000;
  scheduled.shift().fn();
  assert.equal(listBackups({ backupDir }).items.filter((i) => i.kind === 'daily').length, 1);
  assert.equal(scheduled.length, 0, '成功后不再继续重试');

  // 当日再次周期检查不再生成第 2 份
  db.prepare("INSERT INTO artist (source_names, status) VALUES ('{}', 'confirmed')").run();
  tick();

  const dailies = listBackups({ backupDir }).items.filter((i) => i.kind === 'daily');
  assert.equal(dailies.length, 1);
});
