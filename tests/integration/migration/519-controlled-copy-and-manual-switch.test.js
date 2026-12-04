// B07 M3 seq 519（G-CAND-540）：手动准备核验切换与软件受控复制两种方式；源保留、不覆盖、逐项校验、
// 未过校验不切换；迁移期间只暂停正式图片保存。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRestoreRoutes } from '../../../src/server/restore/routes.js';
import { A, B, C, call, listTree, startServer } from '../library/_fixture.js';
import { composeJob, migrationFixture, restart, settle } from './_fixture.js';

const copyOf = (fx, mode = 'copy') => ({ roots: [{ root: 'gallery', mode, target: fx.target }] });

test('519 受控复制：同内容跳过、逐文件落位、源保留、校验后切换且索引行不变', async (t) => {
  const fx = await migrationFixture(t);
  fs.mkdirSync(path.join(fx.libraryRoot, 'alice', 'empty'));
  fs.mkdirSync(path.join(fx.target, 'alice'), { recursive: true });
  fs.writeFileSync(path.join(fx.target, 'alice', '101 alice.jpg'), A);
  const before = listTree(fx.libraryRoot);
  const rows = fx.services.repo.listAllFiles().map((f) => f.rel_path);
  const { wiring, status } = restart(fx);
  const base = await startServer(t, wiring.routes);

  const checked = await call(base, '/api/migration/check', {
    method: 'POST', body: { root: 'gallery', mode: 'copy', target: fx.target },
  });
  assert.equal(checked.body.ok, true);
  assert.deepEqual([checked.body.checks.files.identical, checked.body.checks.files.pending], [1, 1]);
  assert.equal(fs.existsSync(path.join(fx.target, 'alice', '102 alice.jpg')), false, '预检不复制');

  const started = await call(base, '/api/migration/start', { method: 'POST', body: copyOf(fx) });
  assert.equal(started.status, 200);
  const done = await settle(status);

  assert.equal(done.state, 'done');
  assert.deepEqual([done.roots[0].copied, done.roots[0].total], [2, 2]);
  assert.equal(fx.services.pathConfig.root(), fx.target);
  assert.deepEqual(listTree(fx.libraryRoot), before, '源文件原样保留');
  assert.deepEqual(listTree(fx.target), before);
  assert.ok(fs.statSync(path.join(fx.target, 'alice', 'empty')).isDirectory(), '空目录保留');
  assert.deepEqual(fx.services.repo.listAllFiles().map((f) => f.rel_path), rows);
  assert.equal(fx.services.pathConfig.status().backupDir, `${fx.target}_backup`, '默认备份目录跟随');
});

test('519 同名不同内容：报告冲突、拒绝启动、不覆盖、不切换', async (t) => {
  const fx = await migrationFixture(t);
  const clash = path.join(fx.target, 'alice', '101 alice.jpg');
  fs.mkdirSync(path.dirname(clash), { recursive: true });
  fs.writeFileSync(clash, C);
  const { wiring, status } = restart(fx);
  const base = await startServer(t, wiring.routes);

  const res = await call(base, '/api/migration/start', { method: 'POST', body: copyOf(fx) });

  assert.equal(res.status, 409);
  assert.equal(res.body.error, 'migration_conflict');
  assert.deepEqual(res.body.report.checks.conflicts, ['alice/101 alice.jpg']);
  assert.deepEqual(fs.readFileSync(clash), C);
  assert.equal(fx.services.pathConfig.root(), fx.libraryRoot);
  assert.equal(status().state, 'idle');
});

test('519 手动模式：目标不全不切换；准备完整后核验切换，不复制任何文件', async (t) => {
  const fx = await migrationFixture(t);
  fs.mkdirSync(path.join(fx.target, 'alice'), { recursive: true });
  fs.writeFileSync(path.join(fx.target, 'alice', '101 alice.jpg'), A);
  const { job } = composeJob(fx, { copyFile: async () => assert.fail('手动模式不得复制') });

  await assert.rejects(job.start(copyOf(fx, 'manual')), /migration_target_incomplete/);
  assert.equal(fx.services.pathConfig.root(), fx.libraryRoot);

  fs.writeFileSync(path.join(fx.target, 'alice', '102 alice.jpg'), B);
  await job.start(copyOf(fx, 'manual'));
  assert.equal((await settle(job.status)).state, 'done');
  assert.equal(fx.services.pathConfig.root(), fx.target);
});

test('519 手动模式原目录已整体搬走：按管理记录核对内容，缺一不切换', async (t) => {
  const fx = await migrationFixture(t);
  fs.renameSync(fx.libraryRoot, fx.target);
  await fx.services.presence.verifyPresence();
  const moved = path.join(fx.target, 'alice', '102 alice.jpg');
  const { preflight, job } = composeJob(fx);

  fs.writeFileSync(moved, C);
  const bad = await preflight.check({ root: 'gallery', mode: 'manual', target: fx.target });
  assert.deepEqual(bad.risks.map((r) => r.code), ['migration_index_mismatch']);

  fs.writeFileSync(moved, B);
  await job.start(copyOf(fx, 'manual'));
  assert.equal((await settle(job.status)).state, 'done');
  assert.equal(fx.services.pathConfig.root(), fx.target);
});

test('519 预检：嵌套目标、记录与磁盘不一致、容量不足均不得启动', async (t) => {
  const fx = await migrationFixture(t);
  const { preflight } = composeJob(fx, { statfs: async () => ({ bavail: 0, bsize: 4096 }) });
  const codes = async (target) =>
    (await preflight.check({ root: 'gallery', mode: 'copy', target })).risks.map((r) => r.code);

  assert.deepEqual(await codes(path.join(fx.libraryRoot, 'inside')), ['migration_target_inside_source']);
  assert.deepEqual(await codes(fx.target), ['migration_no_space']);
  fs.rmSync(path.join(fx.libraryRoot, 'alice', '102 alice.jpg'));
  assert.ok((await codes(fx.target)).includes('migration_index_mismatch'));
});

test('519 复制结果校验不一致：停住、不落正式名、不切换', async (t) => {
  const fx = await migrationFixture(t);
  const { job } = composeJob(fx, { copyFile: async (_from, to) => fs.promises.writeFile(to, C) });

  await job.start(copyOf(fx));
  const result = await settle(job.status);

  assert.equal(result.state, 'blocked');
  assert.equal(result.error.code, 'migration_verify_failed');
  assert.deepEqual(listTree(fx.target), []);
  assert.equal(fx.services.pathConfig.root(), fx.libraryRoot);
});

test('519 迁移期间等在写任务结束、关闭保存闸门并拒绝写库动作，结束后恢复', async (t) => {
  const fx = await migrationFixture(t);
  let busy = 1;
  let resumed = 0;
  const saver = { busyCount: () => busy, resume: () => { resumed += 1; } };
  const { job } = composeJob(fx, { savers: [saver] });
  const { gate } = fx.services.pathConfig;
  let confirmed = 0;
  const base = await startServer(t, createRestoreRoutes({
    missing: {},
    service: {},
    pending: { confirm: () => { confirmed += 1; return {}; } },
    assertSaveOpen: () => gate.assertNotMigrating(),
  }));

  await job.start(copyOf(fx));
  await new Promise((resolve) => setTimeout(resolve, 150));
  assert.deepEqual(gate.reasons(), ['migration']);
  assert.equal(fs.existsSync(path.join(fx.target, 'alice', '101 alice.jpg')), false, '在写任务未结束不动文件');
  const refused = await call(base, '/api/restore/pending/1/confirm', { method: 'POST' });
  assert.equal(refused.status, 409);
  assert.equal(refused.body.error, 'file_save_paused');
  assert.equal(confirmed, 0);
  const artistId = fx.services.repo.findFolderByRelPath('alice').artist_id;
  assert.throws(
    () => fx.services.renamer.renameArtistFolder({ artistId, standardName: 'alicia', oldNames: ['alice'] }),
    /file_save_paused/,
  );
  await assert.rejects(job.start(copyOf(fx)), /migration_already_running/);

  busy = 0;
  assert.equal((await settle(job.status)).state, 'done');
  assert.equal(gate.isPaused(), false);
  assert.equal(resumed, 1);
});
