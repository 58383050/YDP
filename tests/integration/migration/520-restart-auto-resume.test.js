// B07 M3 seq 520（G-CAND-541）：中断后重启经严格复核自动续传；任一事实不符停住且不复制；
// 只续用户启动过的根；包文件字节与改名链保持。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createMigrationResume } from '../../../src/server/migration/resume.js';
import { C, listTree, makeFolder } from '../library/_fixture.js';
import { composeJob, interrupted, migrationFixture, restart, settle } from './_fixture.js';

const second = (fx) => path.join(fx.target, 'alice', '102 alice.jpg');
const checkpointFile = (fx) => {
  const dir = path.join(fx.dataDir, 'migration');
  return path.join(dir, fs.readdirSync(dir).find((name) => name.endsWith('.jsonl')));
};

test('520 重启后无需点击自动续传完成；末尾半条检查点记录不算数', async (t) => {
  const fx = await migrationFixture(t);
  const stopped = await interrupted(fx);
  assert.equal(stopped.state, 'failed');
  assert.equal(stopped.roots[0].copied, 1);
  assert.equal(fx.services.pathConfig.root(), fx.libraryRoot);
  const before = listTree(fx.libraryRoot);
  fs.appendFileSync(checkpointFile(fx), '{"body":"{\\"root\\"');

  const done = await settle(restart(fx).status);

  assert.equal(done.state, 'done');
  assert.equal(done.roots[0].copied, 2);
  assert.equal(fx.services.pathConfig.root(), fx.target);
  assert.deepEqual(listTree(fx.libraryRoot), before, '不删源');
  assert.equal(fs.readFileSync(checkpointFile(fx), 'utf8').trim().split('\n').length, 2, '不重复记已验证文件');
});

const blockedCases = [
  ['目标出现同名不同内容', 'migration_conflict', (fx) => fs.writeFileSync(second(fx), C)],
  ['已验证的目标文件丢失', 'migration_state_inconsistent',
    (fx) => fs.rmSync(path.join(fx.target, 'alice', '101 alice.jpg'))],
  ['检查点被改动', 'migration_checkpoint_untrusted', (fx) => {
    const file = checkpointFile(fx);
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('101', '109'));
  }],
  ['检查点丢失', 'migration_checkpoint_untrusted', (fx) => fs.rmSync(checkpointFile(fx))],
  // JOURNAL_LOST_RECORDED_TAIL：已记账的完整记录不见了（整行丢失或被截成半行）。
  ['已提交记录整行丢失', 'migration_checkpoint_untrusted', (fx) => fs.writeFileSync(checkpointFile(fx), '')],
  ['已提交记录被截成半行', 'migration_checkpoint_untrusted', (fx) => {
    const file = checkpointFile(fx);
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').slice(0, -10));
  }],
  ['目标离线', 'migration_target_unavailable', (fx) => fs.renameSync(fx.target, `${fx.target}-offline`)],
  ['同一路径指向了别的目录', 'migration_device_mismatch', (fx) => {
    fs.renameSync(fx.target, `${fx.target}-real`);
    fs.symlinkSync(`${fx.target}-real`, fx.target, 'junction');
  }],
  ['源离线', 'migration_source_unavailable', (fx) => fs.renameSync(fx.libraryRoot, `${fx.libraryRoot}-offline`)],
];

for (const [name, code, disturb] of blockedCases) {
  test(`520 ${name} → blocked(${code})，不复制、不切换`, async (t) => {
    const fx = await migrationFixture(t);
    await interrupted(fx);
    disturb(fx);
    const existedBefore = fs.existsSync(second(fx)) ? fs.readFileSync(second(fx)) : null;

    const result = await settle(restart(fx).status);

    assert.equal(result.state, 'blocked');
    assert.equal(result.error.code, code);
    assert.deepEqual(fs.existsSync(second(fx)) ? fs.readFileSync(second(fx)) : null, existedBefore);
    assert.equal(fx.services.pathConfig.root(), fx.libraryRoot);
    assert.equal(fx.services.pathConfig.gate.isPaused(), false, '停住后不再扣住保存闸门');
  });
}

test('520 容量不足 → blocked，不复制', async (t) => {
  const fx = await migrationFixture(t);
  await interrupted(fx);
  const { checkpoint, preflight, job } = composeJob(fx, { statfs: async () => ({ bavail: 0, bsize: 4096 }) });

  createMigrationResume({ checkpoint, preflight, job, pathConfig: fx.services.pathConfig })();
  const result = await settle(job.status);

  assert.equal(result.error.code, 'migration_no_space');
  assert.equal(fs.existsSync(second(fx)), false);
});

test('520 只续启动过的根：包目录续传字节不变，图库根与文件不被启动', async (t) => {
  const fx = await migrationFixture(t);
  const packageRoot = path.join(fx.dir, 'mpkg');
  const packageTarget = path.join(fx.dir, 'mpkg-moved');
  makeFolder(packageRoot, 'alice', {
    '101 alice.mpkg': Buffer.from([0, 255, 1]),
    '102 alice.bin': Buffer.from([2, 0, 3]),
  });
  fx.services.pathConfig.setPackageRoot(packageRoot);
  const packageBefore = listTree(packageRoot);
  const galleryBefore = listTree(fx.libraryRoot);
  await interrupted(fx, [{ root: 'package', mode: 'copy', target: packageTarget }]);

  const done = await settle(restart(fx).status);

  assert.equal(done.state, 'done');
  assert.deepEqual(listTree(packageTarget), packageBefore);
  assert.equal(fx.services.pathConfig.status().packageRoot, packageTarget);
  assert.equal(fx.services.pathConfig.root(), fx.libraryRoot);
  assert.deepEqual(listTree(fx.libraryRoot), galleryBefore);
  assert.equal(fs.existsSync(fx.target), false);
});

test('520 续传完成后合法画师改名链在新根照常工作', async (t) => {
  const fx = await migrationFixture(t);
  await interrupted(fx);
  await settle(restart(fx).status);
  const artistId = fx.services.repo.findFolderByRelPath('alice').artist_id;

  const renamed = fx.services.renamer.renameArtistFolder({ artistId, standardName: 'alicia', oldNames: ['alice'] });

  assert.equal(renamed.ok, true);
  for (const file of fx.services.repo.listFiles(artistId)) {
    assert.match(file.rel_path, /^alicia\//);
    assert.ok(fs.existsSync(path.join(fx.target, file.rel_path)), file.rel_path);
  }
});

test('520 没有任务或任务已完成时启动不发起任何迁移', async (t) => {
  const fx = await migrationFixture(t);
  assert.equal(restart(fx).status().state, 'idle');
  await interrupted(fx);
  await settle(restart(fx).status);
  fs.writeFileSync(path.join(fx.libraryRoot, 'alice', '103 alice.jpg'), C);

  assert.equal(restart(fx).status().state, 'done');
  assert.equal(fs.existsSync(path.join(fx.target, 'alice', '103 alice.jpg')), false);
});
