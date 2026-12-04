import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { libraryFixture, makeFolder, listTree, A, B, C } from '../../integration/library/_fixture.js';

test('832 矩阵：目标目录占用时整批改名被拒绝且原目录逐字节不变', async (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, 'old', { '101 old.jpg': A });
  makeFolder(libraryRoot, 'new', { 'keep.txt': C });
  await services.scanner.scan();
  const artistId = services.repo.findFolderByRelPath('old').artist_id;
  const before = listTree(libraryRoot);

  const result = services.renamer.renameArtistFolderOnce({
    artistId, standardName: 'new', oldNames: ['old'],
  });

  assert.equal(result.ok, false);
  assert.match(result.error, /target_folder_exists/);
  assert.deepEqual(listTree(libraryRoot), before);
  assert.equal(services.repo.getFolder(artistId).rel_path, 'old');
});

test('832 矩阵：预存同名包目标目录可并入，文件不丢且源目录移除', async (t) => {
  const { dir, libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, 'old', { '101 old.jpg': A });
  await services.scanner.scan();
  const packageRoot = path.join(dir, 'package');
  makeFolder(packageRoot, 'old', { '101 old.mpkg': A });
  makeFolder(packageRoot, 'new', { 'keep.mpkg': B });
  services.pathConfig.setPackageRoot(packageRoot);
  const artistId = services.repo.findFolderByRelPath('old').artist_id;

  const result = services.renamer.renameArtistFolderOnce({
    artistId, standardName: 'new', oldNames: ['old'],
  });

  assert.equal(result.ok, false);
  assert.match(result.error, /package_target_exists/);
  assert.deepEqual(listTree(packageRoot).map(({ rel }) => rel).sort(), ['new/keep.mpkg', 'old/101 old.mpkg']);
  assert.equal(fs.existsSync(path.join(packageRoot, 'old')), true);
});

test('832 矩阵：预存空目标目录不属本次时保留，失败回滚不得删除', async (t) => {
  const { dir, libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, 'old', { '101 old.jpg': A });
  await services.scanner.scan();
  const packageRoot = path.join(dir, 'package');
  makeFolder(packageRoot, 'old', { '101 old.mpkg': A });
  makeFolder(packageRoot, 'new', {});
  services.pathConfig.setPackageRoot(packageRoot);
  const artistId = services.repo.findFolderByRelPath('old').artist_id;

  const result = services.renamer.renameArtistFolderOnce({
    artistId, standardName: 'new', oldNames: ['old'],
  });

  assert.equal(result.ok, false);
  assert.equal(fs.existsSync(path.join(packageRoot, 'new')), true);
  assert.deepEqual(fs.readdirSync(path.join(packageRoot, 'new')), []);
  assert.equal(services.repo.getFolder(artistId).rel_path, 'old');
});
