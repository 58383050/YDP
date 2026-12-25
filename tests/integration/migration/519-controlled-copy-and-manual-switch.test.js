// B07 M3 seq 519（G-CAND-540）：手动准备核验切换与软件受控复制两种方式；源保留、不覆盖、逐项校验、
// 未过校验不切换；迁移期间只暂停正式图片保存。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { startServer } from '../../helpers/server-contract.mjs';
import { createRestoreRoutes } from '../../../src/server/restore/routes.js';
import { A, B, C, call, listTree, makeFolder, startServer as startRouteServer } from '../library/_fixture.js';
import { composeJob, migrationFixture, settle } from './_fixture.js';

const copyOf = (target, mode = 'copy') => ({ roots: [{ root: 'gallery', mode, target }] });

async function startScannedServer(t, prefix) {
  const srv = await startServer(t, { prefix });
  makeFolder(srv.libraryRoot, 'alice', { '101 alice.jpg': A, '102 alice.jpg': B });
  const scan = await srv.request('POST', '/api/library/rescan');
  assert.equal(scan.status, 200, scan.text);
  const target = path.join(srv.dir, 'moved');
  return { srv, target };
}

async function waitMigrationSettled(srv) {
  const deadline = Date.now() + 10000;
  let status;
  while (Date.now() < deadline) {
    status = (await srv.request('GET', '/api/migration/status')).body;
    if (!['copying', 'verifying', 'switching'].includes(status.state)) return status;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error(`migration did not settle, last=${JSON.stringify(status)}`);
}

test('519 受控复制：同内容跳过、逐文件落位、源保留、校验后切换且索引行不变', async (t) => {
  const { srv, target } = await startScannedServer(t, 'r275-519-copy-');
  fs.mkdirSync(path.join(srv.libraryRoot, 'alice', 'empty'));
  fs.mkdirSync(path.join(target, 'alice'), { recursive: true });
  fs.writeFileSync(path.join(target, 'alice', '101 alice.jpg'), A);
  const before = listTree(srv.libraryRoot);
  const rows = srv.openDb({ readOnly: true }).prepare('SELECT rel_path FROM local_file ORDER BY rel_path').all().map((f) => f.rel_path);

  const checked = await srv.request('POST', '/api/migration/check', {
    root: 'gallery', mode: 'copy', target,
  });
  assert.equal(checked.status, 200, checked.text);
  assert.equal(checked.body.ok, true);
  assert.deepEqual([checked.body.checks.files.identical, checked.body.checks.files.pending], [1, 1]);
  assert.equal(fs.existsSync(path.join(target, 'alice', '102 alice.jpg')), false, '预检不复制');

  const started = await srv.request('POST', '/api/migration/start', copyOf(target));
  assert.equal(started.status, 200, started.text);
  const done = await waitMigrationSettled(srv);

  assert.equal(done.state, 'done');
  assert.deepEqual([done.roots[0].copied, done.roots[0].total], [2, 2]);
  const libStatus = (await srv.request('GET', '/api/library/status')).body.status;
  assert.equal(libStatus.root, target);
  assert.deepEqual(listTree(srv.libraryRoot), before, '源文件原样保留');
  assert.deepEqual(listTree(target), before);
  assert.ok(fs.statSync(path.join(target, 'alice', 'empty')).isDirectory(), '空目录保留');
  assert.deepEqual(
    srv.openDb({ readOnly: true }).prepare('SELECT rel_path FROM local_file ORDER BY rel_path').all().map((f) => f.rel_path),
    rows,
  );
  assert.equal(libStatus.backupDir, `${target}_backup`, '默认备份目录跟随');
});

test('519 同名不同内容：报告冲突、拒绝启动、不覆盖、不切换', async (t) => {
  const { srv, target } = await startScannedServer(t, 'r275-519-clash-');
  const clash = path.join(target, 'alice', '101 alice.jpg');
  fs.mkdirSync(path.dirname(clash), { recursive: true });
  fs.writeFileSync(clash, C);

  const res = await srv.request('POST', '/api/migration/start', copyOf(target));
  assert.equal(res.status, 409);
  assert.equal(res.body.error, 'migration_conflict');
  assert.deepEqual(res.body.report.checks.conflicts, ['alice/101 alice.jpg']);
  assert.deepEqual(fs.readFileSync(clash), C);
  assert.equal((await srv.request('GET', '/api/library/status')).body.status.root, srv.libraryRoot);
  assert.equal((await srv.request('GET', '/api/migration/status')).body.state, 'idle');
});

test('519 手动模式：目标不全不切换；准备完整后核验切换，不复制任何文件', async (t) => {
  const { srv, target } = await startScannedServer(t, 'r275-519-manual-');
  fs.mkdirSync(path.join(target, 'alice'), { recursive: true });
  fs.writeFileSync(path.join(target, 'alice', '101 alice.jpg'), A);

  const bad = await srv.request('POST', '/api/migration/start', copyOf(target, 'manual'));
  assert.ok(bad.status >= 400, bad.text);
  assert.match(bad.text, /migration_target_incomplete/);
  assert.equal((await srv.request('GET', '/api/library/status')).body.status.root, srv.libraryRoot);

  fs.writeFileSync(path.join(target, 'alice', '102 alice.jpg'), B);
  const ok = await srv.request('POST', '/api/migration/start', copyOf(target, 'manual'));
  assert.equal(ok.status, 200, ok.text);
  assert.equal((await waitMigrationSettled(srv)).state, 'done');
  assert.equal((await srv.request('GET', '/api/library/status')).body.status.root, target);
});

test('519 手动模式原目录已整体搬走：按管理记录核对内容，缺一不切换', async (t) => {
  const { srv, target } = await startScannedServer(t, 'r275-519-moved-');
  fs.renameSync(srv.libraryRoot, target);
  await srv.request('POST', '/api/library/rescan');
  const moved = path.join(target, 'alice', '102 alice.jpg');

  fs.writeFileSync(moved, C);
  const bad = await srv.request('POST', '/api/migration/check', { root: 'gallery', mode: 'manual', target });
  assert.equal(bad.status, 200, bad.text);
  assert.deepEqual(bad.body.risks.map((r) => r.code), ['migration_index_mismatch']);

  fs.writeFileSync(moved, B);
  const ok = await srv.request('POST', '/api/migration/start', copyOf(target, 'manual'));
  assert.equal(ok.status, 200, ok.text);
  assert.equal((await waitMigrationSettled(srv)).state, 'done');
  assert.equal((await srv.request('GET', '/api/library/status')).body.status.root, target);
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

  await job.start(copyOf(fx.target));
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
  const base = await startRouteServer(t, createRestoreRoutes({
    missing: {},
    service: {},
    pending: { confirm: () => { confirmed += 1; return {}; } },
    assertSaveOpen: () => gate.assertNotMigrating(),
  }));

  await job.start(copyOf(fx.target));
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
  await assert.rejects(job.start(copyOf(fx.target)), /migration_already_running/);

  busy = 0;
  assert.equal((await settle(job.status)).state, 'done');
  assert.equal(gate.isPaused(), false);
  assert.equal(resumed, 1);
});
