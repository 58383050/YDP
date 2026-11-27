// B07 M1 seq 782 (GM-249): 当日管理数据变化且无成功当日备份时完成一次，不为备份强行停止后台下载。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createBackupEnv, seedManagedData } from './_backup-fixture.js';
import { createDailyBackup } from '../../../src/server/backup/daily.js';
import { listBackups } from '../../../src/server/backup/list.js';
import { createRunner } from '../../../src/server/download/runner.js';
import { createDownloadRepository } from '../../../src/server/download/repository.js';
import { createDownloadReadModel } from '../../../src/server/download/read-model.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('782 F08 正式日备装配直接使用负载函数与下载面板 running 数组', () => {
  const wiring = fs.readFileSync(path.join(ROOT, 'src/server/wiring/backup-domain.js'), 'utf8');
  const main = fs.readFileSync(path.join(ROOT, 'src/server/main.js'), 'utf8');
  assert.match(wiring, /clock, isBackendBusy\s*}\)/);
  assert.match(main, /isBackendBusy: \(\) => download\.panel\(\)\.running\.some\(/);
});

test('782 无活跃负载信号时 daily 正常执行，且不改写下载任务状态', (t) => {
  const { backupDir, dataDir, db } = createBackupEnv(t);
  const { artistId, workId } = seedManagedData(db);

  db.prepare(
    "INSERT INTO download_task (artist_id, work_id, page_index, url, ext, target_rel_path, status, run_epoch, created_at, updated_at) VALUES (?, ?, 0, 'https://example.invalid/1.jpg', 'jpg', 'a/1.jpg', 'running', 1, 1000, 1000)",
  ).run(artistId, workId);

  const daily = createDailyBackup({
    db,
    dataDir,
    getBackupDir: () => backupDir,
    getDailyKeep: () => 7,
    now: () => 1_700_000_000_000,
    intervalFn: () => ({ unref() {} }),
  });
  t.after(() => daily.stop());

  daily.start();
  assert.equal(listBackups({ backupDir }).items.filter((i) => i.kind === 'daily').length, 1);
  const taskStatus = db.prepare('SELECT status FROM download_task').get().status;
  assert.equal(taskStatus, 'running', 'daily 备份不得停止或取消运行中的下载任务');

  const dailySrc = fs.readFileSync(path.join(ROOT, 'src/server/backup/daily.js'), 'utf8');
  assert.equal(/abortForArtist|pause\(|cancel/i.test(dailySrc), false, 'daily.js 不得调用暂停/取消下载');
});

test('782 F11 真实下载执行器活跃期间 daily 让位退避且不中断下载，下载完成后重试生成 daily', async (t) => {
  const { backupDir, dataDir, db } = createBackupEnv(t);
  const { artistId, workId } = seedManagedData(db);

  let releaseTransfer = null;
  let settledResolve = null;
  const settled = new Promise((r) => { settledResolve = r; });

  const repo = createDownloadRepository(db);
  const readModel = createDownloadReadModel({ repo, runEpoch: 1, progressOf: () => null });
  const task = repo.createTask({
    artistId,
    workId,
    pageIndex: 0,
    url: 'https://example.invalid/101.jpg',
    ext: 'jpg',
    targetRelPath: 'a/101.jpg',
    contentKey: 'k',
    versionId: null,
    runEpoch: 1,
    now: 1_700_000_000_000,
  });

  const runner = createRunner({
    repo,
    transfer: () => new Promise((resolve) => {
      releaseTransfer = () => resolve({ bytes: Buffer.from([1, 2, 3]) });
    }),
    write: (_task, bytes) => ({ fileRelPath: 'a/101.jpg', contentKey: 'k', fileSize: bytes.length }),
    schedule: (fn) => setTimeout(fn, 1),
    clock: () => 1_700_000_000_000,
    runEpoch: 1,
    concurrency: 1,
    onTaskSettled: () => settledResolve(),
  });

  runner.start();
  assert.equal(repo.getTask(task.id).status, 'running', '下载执行器应已将任务推进为 running');
  assert.equal(readModel.panel().running.some((item) => item.status === 'running'), true);

  const scheduled = [];
  let tick;
  const daily = createDailyBackup({
    db,
    dataDir,
    getBackupDir: () => backupDir,
    getDailyKeep: () => 7,
    isBusy: () => (readModel.panel().running ?? []).some((item) => item.status === 'running'),
    now: () => 1_700_006_400_000,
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

  daily.start();
  assert.equal(listBackups({ backupDir }).items.length, 0, '下载忙碌期间应让位延后');
  assert.equal(scheduled.length, 1, '忙碌让位应排入退避重试');
  tick();
  assert.equal(scheduled.length, 1, '常规定时检查不应反复推迟已经安排的重试');
  assert.equal(repo.getTask(task.id).status, 'running', '下载任务不得被暂停或中断');

  releaseTransfer();
  await settled;
  assert.equal(repo.getTask(task.id).status, 'completed');
  assert.equal(readModel.panel().running.some((item) => item.status === 'running'), false);

  scheduled.shift().fn();
  assert.equal(listBackups({ backupDir }).items.filter((i) => i.kind === 'daily').length, 1);
});
