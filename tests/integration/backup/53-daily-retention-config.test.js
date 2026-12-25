// B07 M1 seq 53 (G-CAND-58): 可配置日常自动备份保留份数（默认 7，调低后立即安全清理现有超额历史，独立于 import 5 份与安全快照，先验最新可用再删超额，保护在用/未完成/待恢复）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createBackupEnv, seedManagedData } from './_backup-fixture.js';
import { createBackup } from '../../../src/server/backup/create.js';
import { pruneBackups } from '../../../src/server/backup/retention.js';
import { listBackups } from '../../../src/server/backup/list.js';
import { createDailyBackup } from '../../../src/server/backup/daily.js';
import { requestRestore } from '../../../src/server/backup/restore.js';
import { createUiPrefRoutes as createTaskRoutes } from '../../../src/server/crawl/ui-pref-routes.js';
import { createUiPrefs } from '../../../src/server/crawl/ui-prefs.js';
import {
  MANAGED_BACKUP_KEEP_DAILY,
  parseManagedBackupKeepDaily,
} from '../../../src/server/platform/ui-pref-catalog.js';

test('53 managed_backup_keep_daily 默认 7，1..365 可配，非法值 400 不落库，调低上限触发清理现有超额日备', (t) => {
  const { db, dataDir, backupDir } = createBackupEnv(t);
  seedManagedData(db);
  assert.equal(MANAGED_BACKUP_KEEP_DAILY, 'managed_backup_keep_daily');
  assert.equal(parseManagedBackupKeepDaily(null), 7);

  for (let i = 0; i < 3; i += 1) {
    createBackup({ db, backupDir, kind: 'daily', now: () => 1_700_000_000_000 + i * 1000 });
  }

  const prefs = createUiPrefs(db);
  const daily = createDailyBackup({
    db,
    dataDir,
    getBackupDir: () => backupDir,
    getDailyKeep: () => parseManagedBackupKeepDaily(prefs.get(MANAGED_BACKUP_KEEP_DAILY)),
  });
  const routes = createTaskRoutes({
    view: { listTasks: () => [], taskDetail: () => null },
    prefs,
    onPrefUpdated: (key) => {
      if (key === MANAGED_BACKUP_KEEP_DAILY) daily.pruneExisting();
    },
  });
  const get = routes.find((r) => r.method === 'GET' && r.path === '/api/ui-prefs/:key');
  const put = routes.find((r) => r.method === 'PUT' && r.path === '/api/ui-prefs/:key');

  assert.equal(get.handler({ params: { key: MANAGED_BACKUP_KEEP_DAILY } }).value, '7');
  assert.equal(put.handler({ params: { key: MANAGED_BACKUP_KEEP_DAILY }, body: { value: 2 } }).value, '2');
  assert.equal(get.handler({ params: { key: MANAGED_BACKUP_KEEP_DAILY } }).value, '2');
  assert.equal(listBackups({ backupDir }).items.filter((i) => i.kind === 'daily').length, 2, 'F04：调低保留份数后立即安全清理现有超额日备');

  for (const bad of [0, -1, 366, 1.5, '7', null]) {
    assert.throws(
      () => put.handler({ params: { key: MANAGED_BACKUP_KEEP_DAILY }, body: { value: bad } }),
      (e) => e.status === 400,
    );
  }
  assert.equal(get.handler({ params: { key: MANAGED_BACKUP_KEEP_DAILY } }).value, '2');
});

test('53 校验最新日常备份通过才删超额，且不删 import/restore/migration/未完成/pending-restore/EBUSY 文件', (t) => {
  const { backupDir, dataDir, db } = createBackupEnv(t);
  seedManagedData(db);

  const dailies = [];
  for (let i = 0; i < 5; i += 1) {
    dailies.push(createBackup({ db, backupDir, kind: 'daily', now: () => 1_700_000_000_000 + i * 1000 }));
  }
  const imp = createBackup({ db, backupDir, kind: 'import', now: () => 1_700_000_010_000 });
  const rst = createBackup({ db, backupDir, kind: 'restore', now: () => 1_700_000_011_000 });
  const mig = createBackup({ db, backupDir, kind: 'migration', now: () => 1_700_000_012_000 });
  const partFile = path.join(backupDir, '.part-unfinished.sqlite');
  fs.writeFileSync(partFile, 'partial');

  requestRestore({ file: dailies[0].file, dataDir });
  const latest = dailies.at(-1).file;
  const goodBytes = fs.readFileSync(latest);
  const malformed = new DatabaseSync(latest);
  malformed.exec('DROP TABLE source_adapter');
  malformed.close();

  pruneBackups({
    backupDir,
    dailyKeep: 2,
    dataDir,
  });
  for (const d of dailies) assert.equal(fs.existsSync(d.file), true, '校验失败时不得删除任何旧日常备份');
  fs.writeFileSync(latest, goodBytes);

  const busyFile = dailies[1].file;
  const fsOps = {
    ...fs,
    unlinkSync(target) {
      if (path.resolve(target) === path.resolve(busyFile)) {
        const err = new Error('EBUSY');
        err.code = 'EBUSY';
        throw err;
      }
      return fs.unlinkSync(target);
    },
  };
  pruneBackups({ backupDir, dailyKeep: 2, dataDir, fsOps });
  assert.equal(fs.existsSync(dailies[2].file), false, '仅清理可删除的超额日备');
  assert.equal(fs.existsSync(dailies[0].file), true, 'pending-restore 保护文件保留');
  assert.equal(fs.existsSync(busyFile), true, 'EBUSY 正在使用文件保留');
  assert.equal(fs.existsSync(dailies[3].file), true);
  assert.equal(fs.existsSync(dailies[4].file), true);
  assert.equal(fs.existsSync(imp.file), true, 'import 快照不被 daily 清理');
  assert.equal(fs.existsSync(rst.file), true, 'restore 快照独立保护');
  assert.equal(fs.existsSync(mig.file), true, 'migration 快照独立保护');
  assert.equal(fs.existsSync(partFile), true, '未完成 .part- 文件不被删除');
});
