// B07 M3 seq 518—520：包根切换后，合法改名/合并联动包根画师目录与匹配的 .mpkg/.bin；
// 字节不变，占用即拒绝且两根保持原名。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PACKAGE_HOLD } from '../../../src/server/library/path-config.js';
import { A, B, C, hashSet, listTree, makeFolder, manualScheduler } from '../library/_fixture.js';
import { composeJob, migrationFixture, settle } from './_fixture.js';

async function migratedPackage(t) {
  const scheduler = manualScheduler();
  const fx = await migrationFixture(t, { schedule: scheduler.schedule });
  const original = path.join(fx.dir, 'mpkg');
  const packageRoot = path.join(fx.dir, 'mpkg-moved');
  makeFolder(original, 'alice', { '101 alice.mpkg': A, '102 alice.bin': B, 'note.txt': C });
  makeFolder(original, 'alice/sub', { '103 alice.mpkg': C });
  fx.services.pathConfig.setPackageRoot(original);
  const { job } = composeJob(fx);
  await job.start({ roots: [{ root: 'package', mode: 'copy', target: packageRoot }] });
  assert.equal((await settle(job.status)).state, 'done');
  const artistId = fx.services.repo.findFolderByRelPath('alice').artist_id;
  const rename = () =>
    fx.services.renamer.renameArtistFolder({ artistId, standardName: 'alicia', oldNames: ['alice'] });
  return { ...fx, original, packageRoot, artistId, rename, scheduler };
}

const names = (root) => listTree(root).map((f) => f.rel);

test('519 PACKAGE_RENAME_AFTER_SWITCH：两根一起改名，包文件字节不变，原包目录不动', async (t) => {
  const fx = await migratedPackage(t);
  const bytes = hashSet(fx.packageRoot);
  const originalBefore = listTree(fx.original);

  assert.equal(fx.rename().ok, true);

  // R-08：深层子目录不在改名范围——搬入新根但内部名不变。
  assert.deepEqual(names(fx.packageRoot), [
    'alicia/101 alicia.mpkg', 'alicia/102 alicia.bin', 'alicia/note.txt', 'alicia/sub/103 alice.mpkg',
  ]);
  assert.deepEqual(hashSet(fx.packageRoot), bytes);
  assert.equal(fs.existsSync(path.join(fx.packageRoot, 'alice')), false);
  assert.ok(fs.existsSync(path.join(fx.libraryRoot, 'alicia', '101 alicia.jpg')));
  assert.deepEqual(listTree(fx.original), originalBefore);
});

for (const [label, occupy] of [
  ['包根已有新名目录', (fx) => makeFolder(fx.packageRoot, 'alicia', { 'keep.mpkg': C })],
  ['同目录已有改名后的同名包文件', (fx) => makeFolder(fx.packageRoot, 'alice', { '101 alicia.mpkg': C })],
  ['包根离线', (fx) => fs.renameSync(fx.packageRoot, `${fx.packageRoot}-offline`)],
]) {
  test(`519 改名遇${label}：拒绝，两根保持原名、内容不丢`, async (t) => {
    const fx = await migratedPackage(t);
    occupy(fx);
    const galleryBefore = listTree(fx.libraryRoot);
    const packageBefore = fs.existsSync(fx.packageRoot) ? listTree(fx.packageRoot) : null;

    const result = fx.rename();

    assert.equal(result.ok, false);
    assert.equal(result.continueOnOldDir, true);
    assert.deepEqual(listTree(fx.libraryRoot), galleryBefore);
    assert.deepEqual(fs.existsSync(fx.packageRoot) ? listTree(fx.packageRoot) : null, packageBefore);
    assert.equal(fs.existsSync(path.join(fx.libraryRoot, 'alicia')), false);
  });
}

test('519 画师文件夹合并同样联动包根', async (t) => {
  const fx = await migratedPackage(t);
  makeFolder(fx.libraryRoot, 'alice_old', { '104 alice_old.jpg': C });
  makeFolder(fx.packageRoot, 'alice_old', { '104 alice_old.mpkg': C });

  const merged = fx.services.renamer.mergeArtistFolders({
    artistId: fx.artistId, sourceFolders: ['alice', 'alice_old'], standardName: 'alice', oldNames: ['alice_old'],
  });

  assert.equal(merged.ok, true);
  assert.ok(fs.existsSync(path.join(fx.packageRoot, 'alice', '104 alice.mpkg')));
  assert.equal(fs.existsSync(path.join(fx.packageRoot, 'alice_old')), false);
});

test('519 迁移持有期间后台改名重试同样不写盘', async (t) => {
  const fx = await migratedPackage(t);
  const occupied = makeFolder(fx.packageRoot, 'alicia', { 'keep.mpkg': C });
  assert.equal(fx.rename().pending, true);
  fs.rmSync(occupied, { recursive: true });
  fx.services.pathConfig.gate.pause(PACKAGE_HOLD);
  const before = listTree(fx.packageRoot);

  fx.scheduler.flush();

  assert.deepEqual(listTree(fx.packageRoot), before);
  assert.equal(fs.existsSync(path.join(fx.libraryRoot, 'alicia')), false);
});

test('519 包目录迁移持有期间改名拒绝，图库正式保存不受影响', async (t) => {
  const fx = await migratedPackage(t);
  const { gate } = fx.services.pathConfig;
  gate.pause(PACKAGE_HOLD);
  const before = listTree(fx.packageRoot);

  assert.throws(fx.rename, /file_save_paused/);
  assert.equal(gate.isPaused(), false);
  assert.deepEqual(listTree(fx.packageRoot), before);
});
