// 图库路径配置 / 迁移 / 切换闸门集成用例（578/579/580）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { libraryFixture, makeFolder, listTree } from './_fixture.js';

const IMG = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

function migratedRoot(dir) {
  const newRoot = path.join(dir, 'newlib');
  fs.mkdirSync(newRoot);
  return newRoot;
}

test('578 图库迁移完成后关联路径指向新目录且图片可经该关联访问，配置与画师数据保留', async (t) => {
  const { dir, libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': IMG });
  await services.scanner.scan();
  const foldersBefore = services.repo.listFolders();
  const filesBefore = services.repo.listAllFiles();
  // 用户已把整个图库搬到新目录（真实文件 I/O 模拟）
  const newRoot = migratedRoot(dir);
  fs.cpSync(libraryRoot, newRoot, { recursive: true });
  services.pathConfig.stageRoot(newRoot);
  const status = services.pathConfig.commitRoot();
  // (1) 关联路径指向新目录，图片可经该关联访问
  assert.equal(status.root, newRoot);
  assert.equal(fs.existsSync(path.join(status.root, '画师甲', '144510338 p0 画师甲.jpg')), true);
  // (2) 配置与画师数据完整保留（记录数与内容断言）
  assert.deepEqual(services.repo.listFolders(), foldersBefore);
  assert.deepEqual(services.repo.listAllFiles(), filesBefore);
  assert.equal(status.migrationState, 'idle');
});

test('578 迁移失败或中断时配置与画师数据不丢损，失败如实呈现为未完成且不伪报完成', async (t) => {
  const { dir, libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': IMG });
  await services.scanner.scan();
  const foldersBefore = services.repo.listFolders();
  const filesBefore = services.repo.listAllFiles();
  const rootBefore = services.pathConfig.status().root;
  // 失败注入：目标目录不存在（或不可访问）
  services.pathConfig.stageRoot(path.join(dir, 'not-a-real-dir'));
  const failed = services.pathConfig.commitRoot();
  assert.equal(failed.migrationState, 'incomplete', '本迁移标记为未完成');
  assert.equal(failed.pendingRoot, '', '撤销未提交变更');
  assert.equal(failed.root, rootBefore, '维持提交前有效路径，不伪报完成');
  assert.deepEqual(services.repo.listFolders(), foldersBefore, '画师数据不丢损');
  assert.deepEqual(services.repo.listAllFiles(), filesBefore);
});

test('579 默认管理备份目录随图库位置更新，既有备份记录保留可查，更新失败不覆盖旧配置', (t) => {
  const { dir, libraryRoot, services } = libraryFixture(t);
  const first = services.pathConfig.status();
  const oldBackup = first.backupDir;
  const newRoot = migratedRoot(dir);
  services.pathConfig.stageRoot(newRoot);
  const after = services.pathConfig.commitRoot();
  // (1) 默认管理备份目录随图库位置更新
  assert.notEqual(after.backupDir, oldBackup);
  assert.equal(after.backupDir, path.join(path.dirname(newRoot), `${path.basename(newRoot)}_backup`));
  // (2) 既有备份记录保留可查
  assert.ok(after.backupHistory.includes(oldBackup));
  // (3) 更新失败不覆盖旧配置
  const keep = services.pathConfig.status();
  services.pathConfig.stageRoot(path.join(dir, 'missing-dir'));
  services.pathConfig.commitRoot();
  assert.equal(services.pathConfig.status().backupDir, keep.backupDir, '失败不覆盖旧配置');
  assert.ok(services.pathConfig.status().backupHistory.includes(oldBackup));
});

test('580 切换期间暂停受影响下载、安全切换后自动恢复，暂停期间不产生半写文件', async (t) => {
  const { dir, libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': IMG });
  await services.scanner.scan();
  const before = listTree(libraryRoot);
  const newRoot = migratedRoot(dir);
  services.pathConfig.stageRoot(newRoot);
  // (1) 切换期间暂停受影响的正式图片下载任务
  const staged = services.pathConfig.status();
  assert.equal(staged.paused, true);
  assert.ok(staged.pauseReasons.includes('switch'));
  // (3) 暂停期间不产生半写文件（库域切换本身不写任何文件）
  assert.deepEqual(listTree(libraryRoot), before);
  services.pathConfig.commitRoot();
  // (2) 路径安全切换后自动恢复，不需用户手动重启
  const done = services.pathConfig.status();
  assert.equal(done.paused, false);
  assert.deepEqual(done.pauseReasons, []);
});
