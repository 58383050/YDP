// B07 M3 seq 520：重启后先复核作业内全部根，任一根有变化或冲突就在任何复制与切换之前停住。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { C } from '../library/_fixture.js';
import { interrupted, restart, settle, twoRoots } from './_fixture.js';

test('520 COMMITTED_BYTES_CHANGED：已切换根的已验证文件字节变了，包目录不续传', async (t) => {
  const fx = await twoRoots(t);
  const stopped = await interrupted(fx, fx.roots, 4);
  assert.deepEqual(stopped.roots.map((r) => [r.phase, r.copied]), [['switched', 2], ['copying', 1]]);
  fs.writeFileSync(path.join(fx.target, 'alice', '101 alice.jpg'), C);

  const result = await settle(restart(fx).status);

  assert.equal(result.state, 'blocked');
  assert.equal(result.error.code, 'migration_state_inconsistent');
  assert.equal(fs.existsSync(path.join(fx.packageTarget, 'alice', '102 alice.bin')), false);
  assert.equal(fx.services.pathConfig.status().packageRoot, fx.packageRoot);
  assert.equal(fx.services.pathConfig.root(), fx.target, '既有配置保持');
  assert.ok(fs.existsSync(path.join(fx.packageTarget, 'alice', '101 alice.mpkg')), '已验证文件保留');
});

// 图库手动准备并先完成切换，包目录受控复制第一项后中断。
async function manualGalleryThenInterrupted(t, { removeSource }) {
  const fx = await twoRoots(t);
  fs.cpSync(fx.libraryRoot, fx.target, { recursive: true });
  if (removeSource) fs.renameSync(fx.libraryRoot, `${fx.libraryRoot}-away`);
  const roots = [{ root: 'gallery', mode: 'manual', target: fx.target }, fx.roots[1]];
  const stopped = await interrupted(fx, roots, 2);
  assert.deepEqual(stopped.roots.map((r) => [r.phase, r.copied]), [['switched', 2], ['copying', 1]]);
  return fx;
}

for (const [label, removeSource] of [['原目录仍在', false], ['原目录已搬走', true]]) {
  test(`520 COMMITTED_MANUAL_BYTES_CHANGED（${label}）：已切换手动根的文件变了，包目录不续传`, async (t) => {
    const fx = await manualGalleryThenInterrupted(t, { removeSource });
    fs.writeFileSync(path.join(fx.target, 'alice', '101 alice.jpg'), C);

    const result = await settle(restart(fx).status);

    assert.equal(result.state, 'blocked');
    assert.equal(result.error.code, 'migration_state_inconsistent');
    assert.equal(fs.existsSync(path.join(fx.packageTarget, 'alice', '102 alice.bin')), false);
    assert.equal(fx.services.pathConfig.status().packageRoot, fx.packageRoot);
  });

  test(`520 已切换手动根未变化（${label}）时包目录照常续传完成`, async (t) => {
    const fx = await manualGalleryThenInterrupted(t, { removeSource });

    const done = await settle(restart(fx).status);

    assert.equal(done.state, 'done');
    assert.equal(fx.services.pathConfig.status().packageRoot, fx.packageTarget);
  });
}

// 停机期间画师子目录换成指向根外同内容目录的联接：字节一致，实体已越出目标根。
for (const [label, prepare, outside] of [
  ['手动根、原目录仍在', (t) => manualGalleryThenInterrupted(t, { removeSource: false }), (fx) => fx.libraryRoot],
  ['手动根、原目录已搬走', (t) => manualGalleryThenInterrupted(t, { removeSource: true }),
    (fx) => `${fx.libraryRoot}-away`],
  ['受控复制根', async (t) => {
    const fx = await twoRoots(t);
    await interrupted(fx, fx.roots, 4);
    return fx;
  }, (fx) => fx.libraryRoot],
]) {
  test(`520 COMMITTED_MANUAL_ENTRY_REDIRECTED（${label}）：检查点路径被联接重定向即停住`, async (t) => {
    const fx = await prepare(t);
    const inside = path.join(fx.target, 'alice');
    fs.renameSync(inside, path.join(fx.dir, 'alice-aside'));
    fs.symlinkSync(path.join(outside(fx), 'alice'), inside, 'junction');
    assert.deepEqual(
      fs.readFileSync(path.join(inside, '101 alice.jpg')),
      fs.readFileSync(path.join(fx.dir, 'alice-aside', '101 alice.jpg')),
    );

    const result = await settle(restart(fx).status);

    assert.equal(result.state, 'blocked');
    assert.equal(result.error.code, 'migration_state_inconsistent');
    assert.equal(fs.existsSync(path.join(fx.packageTarget, 'alice', '102 alice.bin')), false);
    assert.equal(fx.services.pathConfig.status().packageRoot, fx.packageRoot);
  });
}

test('520 PENDING_MANUAL_PRECHECK_ORDER：待执行的手动根有冲突，图库既不复制也不切换', async (t) => {
  const fx = await twoRoots(t);
  fs.cpSync(fx.packageRoot, fx.packageTarget, { recursive: true });
  const roots = [fx.roots[0], { root: 'package', mode: 'manual', target: fx.packageTarget }];
  const stopped = await interrupted(fx, roots, 2);
  assert.equal(stopped.roots[0].copied, 1);
  fs.writeFileSync(path.join(fx.packageTarget, 'alice', '101 alice.mpkg'), C);

  const result = await settle(restart(fx).status);

  assert.equal(result.state, 'blocked');
  assert.equal(result.error.code, 'migration_conflict');
  assert.equal(fs.existsSync(path.join(fx.target, 'alice', '102 alice.jpg')), false);
  assert.equal(fx.services.pathConfig.root(), fx.libraryRoot);
  assert.equal(fx.services.pathConfig.status().packageRoot, fx.packageRoot);
});

test('520 待执行的手动根复核通过时，两根照常续传完成', async (t) => {
  const fx = await twoRoots(t);
  fs.cpSync(fx.packageRoot, fx.packageTarget, { recursive: true });
  const roots = [fx.roots[0], { root: 'package', mode: 'manual', target: fx.packageTarget }];
  await interrupted(fx, roots, 2);

  const done = await settle(restart(fx).status);

  assert.equal(done.state, 'done');
  assert.equal(fx.services.pathConfig.root(), fx.target);
  assert.equal(fx.services.pathConfig.status().packageRoot, fx.packageTarget);
});
