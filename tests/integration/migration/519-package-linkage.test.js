// B07 M3 seq 519（G-CAND-540）：图库与包目录独立选迁；包文件原名与字节逐一保全，图库索引在新根逐条命中。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { call, listTree, makeFolder, startServer } from '../library/_fixture.js';
import { composeJob, migrationFixture, settle } from './_fixture.js';

async function withPackage(t) {
  const fx = await migrationFixture(t);
  const packageRoot = path.join(fx.dir, 'mpkg');
  makeFolder(packageRoot, 'alice', {
    '101 alice.mpkg': Buffer.from([0, 255, 1, 254]),
    '102 alice.bin': Buffer.from([2, 0, 0, 3]),
  });
  fx.services.pathConfig.setPackageRoot(packageRoot);
  return { ...fx, packageRoot, packageTarget: path.join(fx.dir, 'mpkg-moved') };
}

test('519 只迁包目录：名称与二进制不变，图库根与图库文件完全不动', async (t) => {
  const fx = await withPackage(t);
  const packageBefore = listTree(fx.packageRoot);
  const galleryBefore = listTree(fx.libraryRoot);
  const { job } = composeJob(fx);

  await job.start({ roots: [{ root: 'package', mode: 'copy', target: fx.packageTarget }] });
  assert.equal((await settle(job.status)).state, 'done');

  assert.deepEqual(listTree(fx.packageTarget), packageBefore);
  assert.deepEqual(listTree(fx.packageRoot), packageBefore);
  assert.equal(fx.services.pathConfig.status().packageRoot, fx.packageTarget);
  assert.equal(fx.services.pathConfig.root(), fx.libraryRoot);
  assert.deepEqual(listTree(fx.libraryRoot), galleryBefore);
});

test('519 只迁图库：包目录不启动、不改动；管理库路径行不变且在新根逐条命中', async (t) => {
  const fx = await withPackage(t);
  const packageBefore = listTree(fx.packageRoot);
  const rows = fx.services.repo.listAllFiles().map((f) => [f.artist_id, f.rel_path]);
  const { job } = composeJob(fx);

  await job.start({ roots: [{ root: 'gallery', mode: 'copy', target: fx.target }] });
  const done = await settle(job.status);

  assert.deepEqual(done.roots.map((r) => r.root), ['gallery']);
  assert.equal(fx.services.pathConfig.status().packageRoot, fx.packageRoot);
  assert.deepEqual(listTree(fx.packageRoot), packageBefore);
  assert.equal(fs.existsSync(fx.packageTarget), false);
  assert.deepEqual(fx.services.repo.listAllFiles().map((f) => [f.artist_id, f.rel_path]), rows);
  for (const [, relPath] of rows) assert.ok(fs.existsSync(path.join(fx.target, relPath)), relPath);
});

test('519 包目录端点只记路径，与图库嵌套或不存在时拒绝', async (t) => {
  const fx = await migrationFixture(t);
  const base = await startServer(t, fx.routes);
  const set = (dir) => call(base, '/api/library/package-root', { method: 'POST', body: { dir } });

  assert.equal((await set(path.join(fx.libraryRoot, 'alice'))).status, 400);
  assert.equal((await set(path.join(fx.dir, 'nowhere'))).status, 400);
  const cleared = await set('');
  assert.equal(cleared.status, 200);
  assert.equal(cleared.body.status.packageRoot, '');
});
