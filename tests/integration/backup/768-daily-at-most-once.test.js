// B07 M1 seq 768 (GM-157): 数据变化时每日自动执行管理数据完整备份至多一次，保留最近 7 份。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createBackupEnv, seedManagedData } from './_backup-fixture.js';
import { createDailyBackup } from '../../../src/server/backup/daily.js';
import { listBackups } from '../../../src/server/backup/list.js';
import { computeDataHashFromDb, dayKeyOf } from '../../../src/server/backup/format.js';

test('768 同日多次数据变化至多 1 份 daily，无变化不备份，跨 9 天变化后保留最近 7 份', async (t) => {
  const { backupDir, dataDir, db } = await createBackupEnv(t);
  seedManagedData(db, { now: 1_700_000_000_000, suffix: 'init' });

  let clock = 1_700_006_400_000; // Day 0
  let tick = null;
  const daily = createDailyBackup({
    db,
    dataDir,
    getBackupDir: () => backupDir,
    getDailyKeep: () => 7,
    now: () => clock,
    intervalFn: (fn) => {
      tick = fn;
      return { unref() {} };
    },
  });
  t.after(() => daily.stop());

  // Day 0 首次变化 -> 生成 1 份
  daily.start();
  assert.equal(listBackups({ backupDir }).items.filter((i) => i.kind === 'daily').length, 1);

  // 同日再次修改数据并触发检查 -> 仍不重复备份
  db.prepare("INSERT INTO artist (source_names, status) VALUES ('{}', 'confirmed')").run();
  clock += 3_600_000;
  tick();
  assert.equal(listBackups({ backupDir }).items.filter((i) => i.kind === 'daily').length, 1);

  // 次日：因昨日首次备份之后有新写入，今日首次检查补做 1 份；之后无变化再过一天则不备份
  clock += 24 * 3_600_000;
  tick();
  assert.equal(listBackups({ backupDir }).items.filter((i) => i.kind === 'daily').length, 2);

  clock += 24 * 3_600_000;
  tick();
  assert.equal(listBackups({ backupDir }).items.filter((i) => i.kind === 'daily').length, 2);

  // 连续 8 天每天都有新变化 -> 最终只保留最近 7 份 daily
  for (let d = 1; d <= 8; d += 1) {
    clock += 24 * 3_600_000;
    db.prepare("INSERT INTO artist (source_names, status) VALUES ('{}', 'confirmed')").run();
    tick();
  }

  const dailies = listBackups({ backupDir }).items.filter((i) => i.kind === 'daily');
  assert.equal(dailies.length, 7, '默认保留最近 7 份 daily');
});

test('768 F05 切换备份目录后同日不重复生成 daily 备份', async (t) => {
  const { dir, backupDir, dataDir, db } = await createBackupEnv(t);
  seedManagedData(db, { now: 1_700_000_000_000, suffix: 'init' });
  const altDir = path.join(dir, 'alt-backups');

  let currentDir = backupDir;
  let clock = 1_700_006_400_000;
  let tick = null;
  const startScheduler = () => createDailyBackup({
    db,
    dataDir,
    getBackupDir: () => currentDir,
    getDailyKeep: () => 7,
    now: () => clock,
    intervalFn: (fn) => {
      tick = fn;
      return { unref() {} };
    },
  });
  const daily = startScheduler();
  daily.start();
  daily.stop();
  assert.equal(listBackups({ backupDir }).items.filter((i) => i.kind === 'daily').length, 1);

  // 同日切换到一个全新的空备份目录并写入新数据，不得再次生成当日第 2 份
  currentDir = altDir;
  db.prepare("INSERT INTO artist (source_names, status) VALUES ('{}', 'confirmed')").run();
  clock += 1_800_000;
  const restarted = startScheduler();
  t.after(() => restarted.stop());
  restarted.start();
  assert.equal(listBackups({ backupDir: altDir }).items.filter((i) => i.kind === 'daily').length, 0);

  // 次日数据仍相对上次成功日不同，新目录允许执行次日备份
  clock += 24 * 3_600_000;
  tick();
  assert.equal(listBackups({ backupDir: altDir }).items.filter((i) => i.kind === 'daily').length, 1);

  // 切回只含更早日备的目录时，仍以最近成功日的摘要判断变化。
  currentDir = backupDir;
  clock += 24 * 3_600_000;
  tick();
  assert.equal(listBackups({ backupDir }).items.filter((i) => i.kind === 'daily').length, 1);
});

for (const revertData of [false, true]) {
  test(`768 R4-N01 成功摘要登记失败后按最新日备判断第三天数据（${revertData ? '恢复到第一天' : '保持第二天'}）`, async (t) => {
    const { dataDir, backupDir, db } = await createBackupEnv(t);
    seedManagedData(db);
    const stateFile = path.join(dataDir, 'daily-backup-state.json');
    let clock = 1_700_006_400_000;
    let failFinalWrite = false;
    const errors = [];
    const daily = createDailyBackup({
      db, dataDir, getBackupDir: () => backupDir, getDailyKeep: () => 7,
      now: () => clock,
      log: (err) => errors.push(err.code),
      fsOps: {
        ...fs,
        renameSync(from, to) {
          if (failFinalWrite && to === stateFile && !JSON.parse(fs.readFileSync(from, 'utf8')).publicationDay) {
            failFinalWrite = false;
            throw Object.assign(new Error('success state write failed'), { code: 'ENOSPC' });
          }
          fs.renameSync(from, to);
        },
      },
    });
    t.after(() => daily.stop());
    const backups = () => listBackups({ backupDir }).items.filter((item) => item.kind === 'daily');
    daily.start();
    daily.stop();
    assert.equal(backups().length, 1);
    const firstHash = backups()[0].dataHash;

    clock += 86_400_000;
    const added = db.prepare("INSERT INTO artist (source_names, status) VALUES ('{}', 'confirmed')").run().lastInsertRowid;
    failFinalWrite = true;
    daily.start();
    daily.stop();
    assert.deepEqual(errors, ['ENOSPC']);
    assert.equal(backups().length, 2);
    const secondHash = backups()[0].dataHash;
    assert.equal(computeDataHashFromDb(db), secondHash);
    assert.notEqual(firstHash, secondHash);
    assert.equal(JSON.parse(fs.readFileSync(stateFile, 'utf8')).lastSuccessDataHash, firstHash);

    clock += 86_400_000;
    if (revertData) db.prepare('DELETE FROM artist WHERE id = ?').run(added);
    daily.start();
    assert.equal(backups().length, revertData ? 3 : 2);
    assert.equal(backups()[0].dataHash, revertData ? firstHash : secondHash);
  });
}

for (const failedWrites of [0, 1, 2]) {
  test(`768 R5_SWITCH_BACK_AFTER_VISIBLE_SUCCESS：发布后及补登共失败 ${failedWrites} 次仍与无故障组一致`, async (t) => {
    const { dir, dataDir, backupDir, db } = await createBackupEnv(t);
    seedManagedData(db);
    const secondDir = path.join(dir, 'backup-b');
    const stateFile = path.join(dataDir, 'daily-backup-state.json');
    let clock = 1_700_006_400_000;
    let target = backupDir;
    let writesToFail = 0;
    let retry;
    const errors = [];
    const fsOps = {
      ...fs,
      renameSync(from, to) {
        if (writesToFail && to === stateFile && !JSON.parse(fs.readFileSync(from, 'utf8')).publicationDay) {
          writesToFail -= 1;
          throw Object.assign(new Error('success state write failed'), { code: 'ENOSPC' });
        }
        fs.renameSync(from, to);
      },
    };
    const newScheduler = () => createDailyBackup({
      db, dataDir, getBackupDir: () => target, getDailyKeep: () => 7,
      now: () => clock, fsOps, log: (err) => errors.push(err.code),
      scheduleFn(fn) { retry = fn; return { unref() {} }; },
    });
    const tick = () => {
      const daily = newScheduler();
      daily.start();
      daily.stop();
    };
    const backups = (directory) => listBackups({ backupDir: directory }).items;
    const readState = () => JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    tick();
    const firstHash = backups(backupDir)[0].dataHash;

    clock += 86_400_000;
    const secondDay = dayKeyOf(clock);
    target = secondDir;
    const { lastInsertRowid } = db.prepare("INSERT INTO artist (source_names, status) VALUES ('{}', 'confirmed')").run();
    writesToFail = failedWrites;
    tick();
    assert.equal(backups(secondDir).length, 1);
    const secondHash = backups(secondDir)[0].dataHash;
    assert.notEqual(firstHash, secondHash);
    if (failedWrites) {
      assert.equal(readState().publicationDay, secondDay);
      assert.equal(readState().lastSuccessDataHash, firstHash);
    }

    clock += 86_400_000;
    const dayThree = newScheduler();
    t.after(() => dayThree.stop());
    retry = null;
    dayThree.start();
    assert.equal(backups(secondDir).length, 1);
    if (failedWrites === 2) {
      assert.equal(readState().publicationDay, secondDay);
      assert.equal(readState().lastSuccessDataHash, firstHash);
      assert.ok(retry, '补登失败应安排退避重试');
      retry();
    }
    dayThree.stop();
    assert.equal(backups(secondDir).length, 1);
    assert.deepEqual(readState(), { lastSuccessDay: secondDay, lastSuccessDataHash: secondHash });
    assert.deepEqual(errors, Array(failedWrites).fill('ENOSPC'));

    clock += 86_400_000;
    target = backupDir;
    db.prepare('DELETE FROM artist WHERE id = ?').run(lastInsertRowid);
    assert.equal(computeDataHashFromDb(db), firstHash);
    tick();
    assert.equal(backups(backupDir).length, 2);
    assert.equal(dayKeyOf(backups(backupDir)[0].createdAt), dayKeyOf(clock));
    assert.equal(backups(backupDir)[0].dataHash, firstHash);
  });
}

for (const formerDirectory of ['在线', '离线', '拒绝访问']) {
  test(`768 F05 日备已落盘、成功记录写入失败，切目录重启同日不重复（旧目录${formerDirectory}）`, async (t) => {
    const { dir, dataDir, backupDir, db } = await createBackupEnv(t);
    seedManagedData(db);
    const stateFile = path.join(dataDir, 'daily-backup-state.json');
    const fsOps = {
      ...fs,
      renameSync(from, to) {
        if (to === stateFile && JSON.parse(fs.readFileSync(from, 'utf8')).lastSuccessDay) {
          throw new Error('state write failed');
        }
        fs.renameSync(from, to);
      },
    };
    let clock = 1_700_006_400_000;
    let tick;
    const makeDaily = (target, fileSystem) => createDailyBackup({
      db,
      dataDir,
      getBackupDir: () => target,
      getDailyKeep: () => 7,
      now: () => clock,
      fsOps: fileSystem,
      log() {},
      intervalFn(fn) { tick = fn; return { unref() {} }; },
    });
    const original = makeDaily(backupDir, fsOps);
    original.start();
    original.stop();
    assert.equal(listBackups({ backupDir }).items.length, 1);
    if (formerDirectory === '离线') fs.renameSync(backupDir, path.join(dir, 'offline-backups'));

    const newDir = path.join(dir, 'new-backup-directory');
    db.exec("INSERT INTO artist (source_names, status) VALUES ('{}', 'confirmed')");
    const restarted = makeDaily(newDir, {
      ...fs,
      readdirSync(target, options) {
        if (formerDirectory === '拒绝访问' && target === backupDir) {
          throw Object.assign(new Error('old directory denied'), { code: 'EACCES' });
        }
        return fs.readdirSync(target, options);
      },
    });
    t.after(() => restarted.stop());
    restarted.start();
    assert.equal(listBackups({ backupDir: newDir }).items.length, 0);
    clock += 86_400_000;
    tick();
    assert.equal(listBackups({ backupDir: newDir }).items.length, 1);
  });
}

for (const phase of ['mkdir', 'publish']) {
  test(`772 默认目录的 ${phase} 遇到 EACCES 后，当日重试可以完成发布`, async (t) => {
    const { backupDir, dataDir, db } = await createBackupEnv(t);
    fs.rmdirSync(backupDir);
    let retry;
    let deny = true;
    const daily = createDailyBackup({
      db, dataDir, getBackupDir: () => backupDir, getDailyKeep: () => 7,
      now: () => 1_700_006_400_000,
      log() {},
      scheduleFn(fn) { retry = fn; return { unref() {} }; },
      fsOps: {
        ...fs,
        mkdirSync(file, options) {
          if (deny && phase === 'mkdir' && file === backupDir) {
            throw Object.assign(new Error('mkdir denied'), { code: 'EACCES' });
          }
          fs.mkdirSync(file, options);
        },
        renameSync(from, to) {
          if (deny && phase === 'publish' && path.dirname(to) === backupDir) {
            throw Object.assign(new Error('publish denied'), { code: 'EACCES' });
          }
          fs.renameSync(from, to);
        },
      },
    });
    t.after(() => daily.stop());
    daily.start();
    assert.equal(fs.existsSync(backupDir), phase === 'publish');
    assert.equal(listBackups({ backupDir }).items.length, 0);
    deny = false;
    retry();
    assert.equal(listBackups({ backupDir }).items.length, 1);
  });
}
