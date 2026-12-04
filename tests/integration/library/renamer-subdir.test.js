// 改名 / 合并 / 失败分支集成用例：临时图库目录上的真实文件 I/O。
// 夹具先经真实 API（scanner.scan）建立画师与登记，再调用 renamer 域用例函数。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { libraryFixture, makeFolder, listTree, A, B, C, hashSet } from './_fixture.js';

test('D019:36 一层子目录本身不产生记录，其内文件按画师目录名入库', async (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '画师甲', {
    '150385156 p0 画师甲.jpg': A,
    '144510338 p0 组.jpg': B,
  });
  makeFolder(libraryRoot, '画师甲/组', { '160000000 p0 画师甲.png': C });
  const r = await services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  // 子目录不是画师、不是展示单位：画师数仍为 1
  assert.equal(services.repo.listFolders().length, 1);
  const rows = services.repo.listFiles(artistId).map((f) => f.rel_path).sort();
  assert.deepEqual(rows, [
    '画师甲/150385156 p0 画师甲.jpg',
    '画师甲/组/160000000 p0 画师甲.png',
  ]);
  // 子目录内文件仍按画师目录名校验，不按子目录名校验
  assert.ok(r.unattributed.includes('画师甲/144510338 p0 组.jpg'));
});

test('D019:42 合并时只在一侧存在的一层子目录保留结构、内部文件改标准名，空目录也保留', async (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '旧名', { '144510338 p0 旧名.jpg': A });
  makeFolder(libraryRoot, '旧名/空组', {});
  await services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  makeFolder(libraryRoot, '旧名_副本', { '160000000 p1 旧名_副本.png': C });
  makeFolder(libraryRoot, '旧名_副本/有图组', { '170000000 p0 旧名_副本.jpg': B });

  const r = services.renamer.mergeArtistFolders({
    artistId,
    sourceFolders: ['旧名', '旧名_副本'],
    standardName: '标准名',
    oldNames: ['旧名', '旧名_副本'],
  });
  assert.equal(r.ok, true);
  const target = path.join(libraryRoot, '标准名');
  assert.equal(fs.existsSync(path.join(target, '空组')), true, '空子目录随合并保留');
  assert.deepEqual(fs.readdirSync(path.join(target, '空组')), [], '空子目录保持为空');
  assert.equal(fs.existsSync(path.join(target, '有图组')), true, '非空子目录按名并入');
  assert.equal(fs.existsSync(path.join(target, '有图组', '170000000 p0 标准名.jpg')), true, '一侧子目录保留、内部文件改标准名');
  assert.equal(fs.existsSync(path.join(target, '有图组', '170000000 p0 旧名_副本.jpg')), false, '子目录内无旧画师名残留');
  assert.equal(fs.existsSync(path.join(libraryRoot, '旧名')), false);
  assert.equal(fs.existsSync(path.join(libraryRoot, '旧名_副本')), false);
});

test('D019:42 两侧都有的同名子目录按文件并入同一组，同名冲突不覆盖不丢图', async (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '旧名', {
    '144510338 p0 旧名.jpg': A,
    '150385156 p0 旧名.png': B,
  });
  makeFolder(libraryRoot, '旧名/组', { '144510338 p0 旧名.jpg': B });
  await services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  makeFolder(libraryRoot, '旧名_副本', { '160000000 p1 旧名_副本.png': C });
  makeFolder(libraryRoot, '旧名_副本/组', { '144510338 p0 旧名.jpg': C });
  const before = [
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
  assert.equal(fs.existsSync(path.join(target, '组')), true);
  // 同名同编号文件各保留一份，内容逐字节一致，整体一张不少
  const names = fs.readdirSync(path.join(target, '组')).sort();
  assert.equal(names.length, 2);
  assert.equal(new Set(names).size, 2);
  assert.deepEqual(hashSet(target), before);
});

test('D019:42 目标目录本身也是来源之一时其文件不改名、不与自己冲突加后缀', async (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '标准名', {
    '144510338 p0 标准名.jpg': A,
    '2 p0 标准名.jpg': B,
  });
  await services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  makeFolder(libraryRoot, '旧名', { '150385156 p0 旧名.jpg': C });

  const r = services.renamer.mergeArtistFolders({
    artistId,
    sourceFolders: ['标准名', '旧名'],
    standardName: '标准名',
    oldNames: ['旧名'],
  });
  assert.equal(r.ok, true);
  assert.deepEqual(fs.readdirSync(path.join(libraryRoot, '标准名')).sort(), [
    '144510338 p0 标准名.jpg',
    '150385156 p0 标准名.jpg',
    '2 p0 标准名.jpg',
  ]);
  assert.equal(fs.existsSync(path.join(libraryRoot, '旧名')), false);
});

test('D019:43 多来源同名子目录同名文件各保留一份，规划期占用可见、无字节覆盖', async (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  const X = Buffer.from([1, 2, 3]);
  const Y = Buffer.from([9, 8, 7]);
  makeFolder(libraryRoot, '旧名', { '150385156 p0 旧名.jpg': A });
  makeFolder(libraryRoot, '旧名/组', { '144510338 p0 旧名.jpg': X });
  await services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  makeFolder(libraryRoot, '标准名/组', {});
  // 第二来源的同名子目录内是同名文件、不同字节（一审同款探针数据）。
  makeFolder(libraryRoot, '旧名_副本', { '160000000 p1 旧名_副本.png': C });
  makeFolder(libraryRoot, '旧名_副本/组', { '144510338 p0 旧名.jpg': Y });
  const before = [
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
  const group = path.join(libraryRoot, '标准名', '组');
  const names = fs.readdirSync(group).sort();
  assert.equal(names.length, 2, '同名文件两份都保留');
  assert.equal(new Set(names).size, 2, '以去重后缀区分，不覆盖');
  assert.ok(names.every((n) => n.startsWith('144510338 p0 标准名')), '组内文件改标准名');
  const bytes = names.map((n) => fs.readFileSync(path.join(group, n)));
  assert.ok(bytes.some((b) => b.equals(X)), '字节 [1,2,3] 保留');
  assert.ok(bytes.some((b) => b.equals(Y)), '字节 [9,8,7] 保留');
  assert.deepEqual(hashSet(path.join(libraryRoot, '标准名')), before, '整体一张不少、逐字节一致');
});

test('D019:42 一侧独有子目录内文件改标准名、子目录结构保留', async (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '旧名', { '144510338 p0 旧名.jpg': A });
  makeFolder(libraryRoot, '旧名/精选组', {
    '150385156 p0 旧名.jpg': B,
    '2 p0 旧名.jpg': C,
  });
  await services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  makeFolder(libraryRoot, '旧名_副本', { '160000000 p1 旧名_副本.png': A });

  const r = services.renamer.mergeArtistFolders({
    artistId,
    sourceFolders: ['旧名', '旧名_副本'],
    standardName: '标准名',
    oldNames: ['旧名', '旧名_副本'],
  });
  assert.equal(r.ok, true);
  const target = path.join(libraryRoot, '标准名');
  assert.equal(fs.existsSync(path.join(target, '精选组')), true, '一侧独有子目录结构保留');
  const names = fs.readdirSync(path.join(target, '精选组')).sort();
  assert.deepEqual(names, ['150385156 p0 标准名.jpg', '2 p0 标准名.jpg'], '内部文件改标准名');
  assert.ok(names.every((n) => !n.includes('旧名')), '子目录内无旧画师名残留');
});
