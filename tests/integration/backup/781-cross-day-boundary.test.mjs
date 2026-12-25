// Seq 781 / 2026-12-19 ruling 12: synthetic day-boundary coverage only. It proves the daily
// scheduler's at-most-once day key, changed-data gate, natural-day rollover and same-day restart
// behavior. It is not evidence for a continuous 24-hour production run.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createBackupEnv } from './_backup-fixture.js';
import { createDailyBackup } from '../../../src/server/backup/daily.js';
import { dayKeyOf } from '../../../src/server/backup/format.js';
import { listBackups } from '../../../src/server/backup/list.js';

test('781 合成跨日：当日只备一次，次日数据变化再备一次，同日重启不重复', async (t) => {
  const { db, dataDir, backupDir } = await createBackupEnv(t);
  let now = new Date(2026, 11, 19, 23, 59, 0).getTime();
  const day1 = dayKeyOf(now);
  const day2 = dayKeyOf(new Date(2026, 11, 20, 0, 1, 0).getTime());
  const errors = [];
  const options = {
    db,
    dataDir,
    getBackupDir: () => backupDir,
    getDailyKeep: () => 7,
    now: () => now,
    checkIntervalMs: 60_000,
    log: (error) => errors.push(error),
  };
  const dailyCount = () => listBackups({ backupDir }).items.filter((item) => item.kind === 'daily').length;
  const state = () => JSON.parse(fs.readFileSync(path.join(dataDir, 'daily-backup-state.json'), 'utf8'));
  async function run(instance = createDailyBackup(options)) {
    instance.start();
    await new Promise((resolve) => setImmediate(resolve));
    instance.stop();
    assert.deepEqual(errors, []);
  }

  await run();
  assert.equal(dailyCount(), 1);
  assert.equal(state().lastSuccessDay, day1);

  db.prepare('INSERT INTO work (created_at) VALUES (?)').run(now);
  now = new Date(2026, 11, 19, 23, 59, 30).getTime();
  await run();
  assert.equal(dailyCount(), 1, '同一自然日内即使数据变化也不得再发布');
  assert.equal(state().lastSuccessDay, day1);

  db.prepare('INSERT INTO work (created_at) VALUES (?)').run(now);
  now = new Date(2026, 11, 20, 0, 1, 0).getTime();
  await run();
  assert.equal(dailyCount(), 2, '跨到下一自然日后，有真实数据变化必须发布一次');
  assert.equal(state().lastSuccessDay, day2);

  db.prepare('INSERT INTO work (created_at) VALUES (?)').run(now);
  now = new Date(2026, 11, 20, 0, 2, 0).getTime();
  await run();
  assert.equal(dailyCount(), 2, '次日发布后同一天不得重复');

  await run(createDailyBackup(options));
  assert.equal(dailyCount(), 2, '同日重启读取持久化状态，不得把成功日清零后重复备份');
  assert.equal(state().lastSuccessDay, day2);
});
