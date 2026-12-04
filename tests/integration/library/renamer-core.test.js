// 改名 / 合并 / 失败分支集成用例：临时图库目录上的真实文件 I/O。
// 夹具先经真实 API（scanner.scan）建立画师与登记，再调用 renamer 域用例函数。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { libraryFixture, makeFolder, listTree, manualScheduler, A, B, C, hashSet } from './_fixture.js';

test('565 同一画师多文件夹可安全合并，保留不同图片及原始编号/页码/格式，失败注入不丢图', async (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '旧名', {
    '144510338 p0 旧名.jpg': A,
    '150385156 p0 旧名.jpg': B,
    '150385156 p0 旧名.jpg.rot': '90',
    '_name_history.md': '# 历史',
  });
  await services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  // 同一画师的第二个文件夹（历史遗留/旧别名目录）：含不同图片 + 一个同名副本。
  makeFolder(libraryRoot, '旧名_副本', {
    '160000000 p1 旧名_副本.png': C,
    '144510338 p0 旧名.jpg': A,
  });
  const sourceHashes = [
    ...hashSet(path.join(libraryRoot, '旧名')),
    ...hashSet(path.join(libraryRoot, '旧名_副本')),
  ].sort();

  const r = services.renamer.mergeArtistFolders({
    artistId,
    sourceFolders: ['旧名', '旧名_副本'],
    standardName: '标准名',
    oldNames: ['旧名', '旧名_副本'],
  });
  assert.equal(r.ok, true);
  const target = path.join(libraryRoot, '标准名');
  assert.equal(fs.existsSync(target), true);
  assert.equal(fs.existsSync(path.join(libraryRoot, '旧名')), false);
  assert.equal(fs.existsSync(path.join(libraryRoot, '旧名_副本')), false);
  // (1)(2) 合并前后不同图片一张不少、逐字节一致
  assert.deepEqual(hashSet(target), sourceHashes);
  const names = listTree(target).map((f) => f.rel.split('/').pop());
  // (3) 文件夹名与图片名中的画师名同步改为标准名，编号/页码/格式保留
  assert.ok(names.includes('144510338 p0 标准名.jpg'));
  assert.ok(names.includes('160000000 p1 标准名.png'));
  assert.ok(names.includes('150385156 p0 标准名.jpg.rot'));
  // 同名冲突不覆盖：两个 144510338 p0 各有唯一名
  assert.equal(names.filter((n) => n.startsWith('144510338 p0')).length, 2);
  // (4) 其他文件字节不变
  assert.equal(fs.readFileSync(path.join(target, '_name_history.md'), 'utf8'), '# 历史');
});

test('565 合并失败或中断时图片不丢失、不损坏（失败注入，回退已移动项）', async (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '旧名', {
    '144510338 p0 旧名.jpg': A,
    '150385156 p0 旧名.jpg': B,
  });
  await services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  makeFolder(libraryRoot, '旧名_副本', { '160000000 p1 旧名_副本.png': C });
  const before = [
    ...hashSet(path.join(libraryRoot, '旧名')),
    ...hashSet(path.join(libraryRoot, '旧名_副本')),
  ].sort();
  // 失败注入：目标目录内预先占用一个目标文件名为目录，renameSync 抛错。
  fs.mkdirSync(path.join(libraryRoot, '标准名'), { recursive: true });
  fs.mkdirSync(path.join(libraryRoot, '标准名', '144510338 p0 标准名.jpg'));

  const r = services.renamer.mergeArtistFolders({
    artistId,
    sourceFolders: ['旧名', '旧名_副本'],
    standardName: '标准名',
    oldNames: ['旧名', '旧名_副本'],
  });
  assert.equal(r.ok, false);
  // 任一时刻每张在案图片均可取得且内容逐字节一致
  const after = [
    ...hashSet(path.join(libraryRoot, '旧名')),
    ...hashSet(path.join(libraryRoot, '旧名_副本')),
  ].sort();
  assert.deepEqual(after, before);
});

test('567 自动标准名与既有文件夹名不同时执行安全重命名，允许覆盖人工命名', async (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '人工命名', {
    '144510338 p0 人工命名.jpg': A,
    '150385156 p0 人工命名.jpg': B,
  });
  await services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  const before = hashSet(path.join(libraryRoot, '人工命名'));
  // (1) 覆盖人工命名，执行重命名
  const r = services.renamer.renameArtistFolder({
    artistId,
    standardName: '标准名',
    oldNames: ['人工命名'],
  });
  assert.equal(r.ok, true);
  assert.equal(r.renamed, true);
  // (2) 不会同时存在新旧两个都可用而内容不完整的目录
  assert.equal(fs.existsSync(path.join(libraryRoot, '人工命名')), false);
  assert.equal(fs.existsSync(path.join(libraryRoot, '标准名')), true);
  assert.deepEqual(hashSet(path.join(libraryRoot, '标准名')), before);
  // (3) 下载路径与记录同步
  assert.equal(services.repo.getFolder(artistId).rel_path, '标准名');
});

test('589 标准名变化时原文件夹自动改名为新名，图片随之保留并改名，后续下载落新目录', async (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '旧名', {
    '144510338 p0 旧名.jpg': A,
    '150385156 p0 旧名.jpg': B,
    '150385156 p0 旧名.jpg.rot': '90',
  });
  await services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  const r = services.renamer.renameArtistFolder({ artistId, standardName: '新名', oldNames: ['旧名'] });
  assert.equal(r.ok, true);
  const names = listTree(path.join(libraryRoot, '新名')).map((f) => f.rel.split('/').pop());
  assert.ok(names.includes('144510338 p0 新名.jpg'), '目录内图片保留并按 593 同步改名');
  assert.ok(names.includes('150385156 p0 新名.jpg.rot'), '旋转记录随改名同步');
  // (3) 后续下载落到新目录：登记路径指向新目录
  assert.equal(services.repo.getFolder(artistId).rel_path, '新名');
  const rows = services.repo.listFiles(artistId);
  assert.ok(rows.length > 0);
  assert.ok(rows.every((f) => f.rel_path.startsWith('新名/')), '记录中的路径同步更新');
});

test('590 改名期间短暂暂停保存，改名成功后自动恢复，暂停窗口不产生写旧目录的新文件', async (t) => {
  const sched = manualScheduler();
  const { libraryRoot, services } = libraryFixture(t, { schedule: sched.schedule });
  makeFolder(libraryRoot, '旧名', { '144510338 p0 旧名.jpg': A });
  await services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  const r = services.renamer.renameArtistFolder({ artistId, standardName: '新名', oldNames: ['旧名'] });
  assert.equal(r.ok, true);
  // (1) 改名期间暂停：闸门历史出现 pause('rename')
  const actions = services.pathConfig.gate.history().filter((h) => h.reason === 'rename').map((h) => h.action);
  assert.deepEqual(actions, ['pause', 'resume']);
  // (2) 成功后自动恢复，无需用户操作
  assert.equal(services.pathConfig.status().paused, false);
  // (3) 暂停窗口内不产生写旧目录的新文件：旧目录已收敛删除，无半写/残留
  assert.equal(fs.existsSync(path.join(libraryRoot, '旧名')), false);
  assert.equal(listTree(path.join(libraryRoot, '新名')).length, 1);
  assert.equal(sched.size, 0, '成功不安排重试');
});

test('591 改名失败继续旧目录下载、后台有界重试、成功后切新目录并迁移', async (t) => {
  const sched = manualScheduler();
  const { libraryRoot, services } = libraryFixture(t, { schedule: sched.schedule });
  makeFolder(libraryRoot, '旧名', { '144510338 p0 旧名.jpg': A, '150385156 p0 旧名.jpg': B });
  await services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  const before = hashSet(path.join(libraryRoot, '旧名'));
  fs.mkdirSync(path.join(libraryRoot, '新名'));
  const fail = services.renamer.renameArtistFolder({ artistId, standardName: '新名', oldNames: ['旧名'] });
  assert.equal(fail.ok, false);
  assert.equal(fail.continueOnOldDir, true, '(1) 继续用旧目录正常下载，不中断');
  assert.equal(fail.pending, true);
  assert.equal(services.pathConfig.status().paused, false, '失败后闸门已恢复，不阻塞');
  assert.deepEqual(hashSet(path.join(libraryRoot, '旧名')), before, '旧目录图片不丢');
  // (2) 后台按重试策略自动重试：调度队列登记一次
  assert.equal(sched.size, 1);
  fs.rmdirSync(path.join(libraryRoot, '新名'));
  sched.flush();
  // (3) 重试成功后切到新目录，已下载文件按 593 迁移/改名
  assert.equal(services.renamer.pending(), null);
  assert.equal(services.repo.getFolder(artistId).rel_path, '新名');
  assert.equal(fs.existsSync(path.join(libraryRoot, '旧名')), false);
  assert.deepEqual(hashSet(path.join(libraryRoot, '新名')), before);
});

test('591 改名失败重试为内置有界重试，耗尽后收敛终止、不留悬挂任务', async (t) => {
  const sched = manualScheduler();
  const { libraryRoot, services } = libraryFixture(t, { schedule: sched.schedule });
  makeFolder(libraryRoot, '旧名', { '144510338 p0 旧名.jpg': A });
  await services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  fs.mkdirSync(path.join(libraryRoot, '新名')); // 持续障碍
  const fail = services.renamer.renameArtistFolder({ artistId, standardName: '新名', oldNames: ['旧名'] });
  assert.equal(fail.ok, false);
  sched.flush(); // 反复触发直至重试耗尽
  assert.equal(services.renamer.pending(), null, '收敛终止，无悬挂任务');
  assert.equal(services.repo.getFolder(artistId).rel_path, '旧名', '仍用旧目录');
  assert.equal(services.pathConfig.status().paused, false);
});

test('593 目录名与已有图片名同步替换，保留编号/格式/内容并同步路径，同名冲突不覆盖不丢图', async (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '旧名', {
    '144510338 p0 旧名.jpg': A,
    '150385156 p2 旧名.png': B,
    // 同名冲突样本：不同内容的同编号文件（来自另一来源，合并进同目录）
    '144510338 p0 旧名-1.jpg': C,
  });
  await services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  const before = hashSet(path.join(libraryRoot, '旧名'));
  const r = services.renamer.renameArtistFolder({ artistId, standardName: '标准名', oldNames: ['旧名'] });
  assert.equal(r.ok, true);
  const target = path.join(libraryRoot, '标准名');
  const names = listTree(target).map((f) => f.rel.split('/').pop());
  // (1)(2) 目录名与图片名同步替换；编号、格式与内容不变
  assert.ok(names.includes('144510338 p0 标准名.jpg'), '编号 p0 与 jpg 格式保留');
  assert.ok(names.includes('150385156 p2 标准名.png'), '编号 p2 与 png 格式保留');
  assert.deepEqual(hashSet(target), before);
  // (3) 记录中的路径同步更新
  assert.ok(services.repo.listFiles(artistId).every((f) => f.rel_path.startsWith('标准名/')));
  // (4) 同名冲突沿用 565 路线：不覆盖既有文件、不丢图
  const p0 = names.filter((n) => n.startsWith('144510338 p0'));
  assert.equal(p0.length, 2);
  assert.equal(new Set(p0).size, 2);
});
