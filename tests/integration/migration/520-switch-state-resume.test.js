// B07 M3 seq 520：切换完成只认本作业走过的切换步与实体复核；已切换的根离线时不续传另一根；
// 任务记录只留有人读的事实。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createLibraryServices } from '../../../src/server/library/routes.js';
import { createMigrationSwitch } from '../../../src/server/migration/switch.js';
import { A, B, listTree, makeFolder } from '../library/_fixture.js';
import { startApp } from '../settings/_app-process.mjs';
import { composeJob, interrupted, migrationFixture, restart, settle, twoRoots } from './_fixture.js';

const savedJob = (fx) => {
  const file = path.join(fx.dataDir, 'migration', 'job.json');
  return JSON.parse(JSON.parse(fs.readFileSync(file, 'utf8')).body).job;
};

test('520 real startup preserves the gallery index when migration recheck rejects the committed target', async (t) => {
  const { db, request } = await startApp(t, {
    async prepare(libraryRoot, dataDir) {
      makeFolder(libraryRoot, 'alice', { '101 alice.jpg': A });
      const target = makeFolder(dataDir, 'moved', {});
      const db = openDatabase(path.join(dataDir, 'r275.db'));
      try {
        migrate(db);
        const identityRepo = createIdentityRepository(db);
        const services = createLibraryServices({ db, identityRepo, config: { libraryRoot } });
        await services.rescan();
        const real = createMigrationSwitch({ pathConfig: services.pathConfig });
        const { job } = composeJob({ dataDir, services }, {
          switcher: {
            ...real,
            apply(item, beforeCommit) {
              real.apply(item, beforeCommit);
              throw new Error('power lost before recording the switch');
            },
          },
        });
        await job.start({ roots: [{ root: 'gallery', mode: 'copy', target }] });
        assert.equal((await settle(job.status)).roots[0].phase, 'switching');
        fs.rmSync(path.join(target, 'alice', '101 alice.jpg'));
        makeFolder(target, 'other-disk-artist', { '102 other-disk-artist.jpg': B });
      } finally {
        db.close();
      }
    },
  });

  const deadline = Date.now() + 2000;
  let result;
  do {
    result = (await request('GET', '/api/migration/status')).body;
    if (result.state === 'blocked') break;
    await delay(20);
  } while (Date.now() < deadline);
  assert.equal(result.error?.code, 'migration_state_inconsistent');
  const folders = db.prepare('SELECT artist_id, rel_path FROM artist_folder ORDER BY rel_path').all();
  assert.deepEqual(folders.map(({ rel_path }) => rel_path), ['alice']);
  const [alice] = folders;
  assert.deepEqual(
    db.prepare('SELECT rel_path, present FROM local_file WHERE artist_id = ? ORDER BY rel_path').all(alice.artist_id)
      .map(({ rel_path, present }) => [rel_path, present]),
    [['alice/101 alice.jpg', 1]],
  );
});

test('520 SWITCH_STRING_WITHOUT_VERIFIED_COMMIT：库路径恰好等于目标不算本作业切换完成', async (t) => {
  const fx = await twoRoots(t);
  await interrupted(fx, fx.roots, 2);
  fx.services.pathConfig.stageRoot(fx.target);
  fx.services.pathConfig.commitRoot();

  const result = await settle(restart(fx).status);

  assert.equal(result.state, 'blocked');
  assert.equal(result.error.code, 'migration_state_inconsistent');
  assert.notEqual(result.roots[0].phase, 'switched');
  assert.deepEqual(listTree(fx.packageTarget), []);
  assert.equal(fx.services.pathConfig.status().packageRoot, fx.packageRoot);
});

test('520 SWITCHED_ROOT_SKIP：已切换的图库根离线时停住，不继续复制包目录', async (t) => {
  const fx = await twoRoots(t);
  const stopped = await interrupted(fx, fx.roots, 3);
  assert.equal(stopped.roots[0].phase, 'switched');
  fs.renameSync(fx.target, `${fx.target}-offline`);

  const result = await settle(restart(fx).status);

  assert.equal(result.state, 'blocked');
  assert.equal(result.error.code, 'migration_target_unavailable');
  assert.deepEqual(listTree(fx.packageTarget), []);
  assert.equal(fx.services.pathConfig.status().packageRoot, fx.packageRoot);
});

test('520 切换已提交、状态未记账即中断：复核目标与检查点后认定完成', async (t) => {
  const fx = await migrationFixture(t);
  makeFolder(fx.target, 'new-local', {});
  const real = createMigrationSwitch({ pathConfig: fx.services.pathConfig });
  const { job } = composeJob(fx, {
    switcher: {
      ...real,
      apply(item, beforeCommit) {
        real.apply(item, beforeCommit);
        throw Object.assign(new Error('power lost'), { code: 'EIO' });
      },
    },
  });
  await job.start({ roots: [{ root: 'gallery', mode: 'copy', target: fx.target }] });
  assert.equal((await settle(job.status)).roots[0].phase, 'switching');
  assert.equal(fx.services.pathConfig.root(), fx.target);
  assert.equal(fx.services.repo.findFolderByRelPath('new-local'), null);

  const done = await settle(restart(fx).status);

  assert.equal(done.state, 'done');
  assert.equal(done.roots[0].phase, 'switched');
  assert.deepEqual(done.roots[0].scan, { added: 1, removed: 0 });
  assert.ok(fx.services.repo.findFolderByRelPath('new-local'));
});

test('520 任务记录与检查点只保留有读者的字段，切换完成只有 phase 一处', async (t) => {
  const fx = await migrationFixture(t);
  const { job } = composeJob(fx);
  await job.start({ roots: [{ root: 'gallery', mode: 'copy', target: fx.target }] });
  await settle(job.status);

  const saved = savedJob(fx);
  assert.deepEqual(Object.keys(saved).sort(), ['error', 'jobId', 'roots', 'state']);
  assert.equal(saved.roots[0].phase, 'switched');
  assert.equal('switched' in saved.roots[0], false);
  const log = path.join(fx.dataDir, 'migration', `checkpoint-${saved.jobId}.jsonl`);
  const [first] = fs.readFileSync(log, 'utf8').trim().split('\n');
  assert.deepEqual(Object.keys(JSON.parse(JSON.parse(first).body)).sort(), ['rel', 'root', 'sha256']);
});
