// B07 M3 seq 520：切换完成只认本作业走过的切换步与实体复核；已切换的根离线时不续传另一根；
// 任务记录只留有人读的事实。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createMigrationSwitch } from '../../../src/server/migration/switch.js';
import { listTree } from '../library/_fixture.js';
import { composeJob, interrupted, migrationFixture, restart, settle, twoRoots } from './_fixture.js';

const savedJob = (fx) => {
  const file = path.join(fx.dataDir, 'migration', 'job.json');
  return JSON.parse(JSON.parse(fs.readFileSync(file, 'utf8')).body).job;
};

test('520 SWITCH_STRING_WITHOUT_VERIFIED_COMMIT：库路径恰好等于目标不算本作业切换完成', async (t) => {
  const fx = twoRoots(t);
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
  const fx = twoRoots(t);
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
  const fx = migrationFixture(t);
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

  const done = await settle(restart(fx).status);

  assert.equal(done.state, 'done');
  assert.equal(done.roots[0].phase, 'switched');
});

test('520 任务记录与检查点只保留有读者的字段，切换完成只有 phase 一处', async (t) => {
  const fx = migrationFixture(t);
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
