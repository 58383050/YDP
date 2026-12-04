// B07 M3 seq 519/520：两根独立按实体位置判定（目录联接别名在复制前拒绝）；
// 手动与受控核验里登记的文件必须是实际普通文件。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { A, listTree, makeFolder } from '../library/_fixture.js';
import { composeJob, migrationFixture } from './_fixture.js';

const link = (to, from) => fs.symlinkSync(to, from, 'junction');

async function withPackage(t) {
  const fx = await migrationFixture(t);
  const packageRoot = path.join(fx.dir, 'mpkg');
  makeFolder(packageRoot, 'alice', { '101 alice.mpkg': A });
  fx.services.pathConfig.setPackageRoot(packageRoot);
  return { ...fx, packageRoot };
}

const gallery = (target) => ({ root: 'gallery', mode: 'copy', target });

test('519 ROOT_ALIAS：指向包目录的联接及其下的新目标都在复制前被拒绝', async (t) => {
  const fx = await withPackage(t);
  const alias = path.join(fx.dir, 'alias');
  link(fx.packageRoot, alias);
  const before = listTree(fx.packageRoot);
  const { job } = composeJob(fx);

  await assert.rejects(job.start({ roots: [gallery(alias)] }), /migration_target_inside_source/);
  await assert.rejects(job.start({ roots: [gallery(path.join(alias, 'fresh'))] }), /migration_target_inside_source/);

  assert.deepEqual(listTree(fx.packageRoot), before);
  assert.equal(fs.existsSync(path.join(fx.packageRoot, 'fresh')), false);
  assert.equal(fx.services.pathConfig.root(), fx.libraryRoot);
});

test('519 ROOT_ALIAS：目标内部的目录联接按冲突拒绝，不经它写进另一根', async (t) => {
  const fx = await withPackage(t);
  fs.mkdirSync(fx.target);
  link(path.join(fx.packageRoot, 'alice'), path.join(fx.target, 'alice'));
  const before = listTree(fx.packageRoot);
  const { job } = composeJob(fx);

  await assert.rejects(job.start({ roots: [gallery(fx.target)] }), /migration_conflict/);
  assert.deepEqual(listTree(fx.packageRoot), before);
});

test('519 ROOT_ALIAS：两根目标实体相同、包目录配置经联接指向图库内部，均拒绝', async (t) => {
  const fx = await withPackage(t);
  fs.mkdirSync(fx.target);
  const same = path.join(fx.dir, 'same');
  link(fx.target, same);
  const { job } = composeJob(fx);
  await assert.rejects(
    job.start({ roots: [gallery(fx.target), { root: 'package', mode: 'copy', target: same }] }),
    /migration_target_inside_source/,
  );
  assert.deepEqual(listTree(fx.target), []);

  const inner = path.join(fx.dir, 'inner');
  link(path.join(fx.libraryRoot, 'alice'), inner);
  assert.throws(() => fx.services.pathConfig.setPackageRoot(inner), /package_root_overlaps_gallery/);

  fs.renameSync(fx.packageRoot, `${fx.packageRoot}-real`);
  link(fx.libraryRoot, fx.packageRoot);
  await assert.rejects(job.start({ roots: [gallery(path.join(fx.dir, 'elsewhere'))] }), /migration_roots_overlap/);
});

test('519 INDEX_FOLDER：无内容键的已拥有记录在目标是目录时不得切换', async (t) => {
  const fx = await migrationFixture(t);
  const artistId = fx.services.repo.findFolderByRelPath('alice').artist_id;
  const relPath = 'alice/200 alice.jpg';
  fs.writeFileSync(path.join(fx.libraryRoot, relPath), A);
  fx.services.repo.upsertFile({ artistId, relPath, present: 1, owned: 1 });
  const { job } = composeJob(fx);

  // 源在原处：登记文件被同名目录顶替。
  fs.rmSync(path.join(fx.libraryRoot, relPath));
  fs.mkdirSync(path.join(fx.libraryRoot, relPath));
  await assert.rejects(job.start({ roots: [gallery(fx.target)] }), /migration_index_mismatch/);

  // 整体搬走后手动核验。
  fs.renameSync(fx.libraryRoot, fx.target);
  await assert.rejects(
    job.start({ roots: [{ root: 'gallery', mode: 'manual', target: fx.target }] }),
    /migration_index_mismatch/,
  );
  assert.equal(fx.services.pathConfig.root(), fx.libraryRoot);
});
