// Seq 781 / 2026-12-19 ruling 15: a manual backup of a large library must be stepwise like the
// automatic daily path. This is an intentional baseline-red until the manual route stops calling
// the synchronous finishSteps loop.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createBackupEnv, seedManagedData } from './_backup-fixture.js';
import { createBackupRoutes } from '../../../src/server/backup/routes.js';
import { listBackups } from '../../../src/server/backup/list.js';

test('781 手动大库备份分步让出事件循环，完成前页面仍可响应且结果一致', async (t) => {
  const { db, dataDir, backupDir } = await createBackupEnv(t);
  seedManagedData(db, { suffix: 'manual-stepwise' });
  db.exec(`WITH RECURSIVE numbers(n) AS (VALUES(1) UNION ALL SELECT n + 1 FROM numbers WHERE n < 3000)
    INSERT INTO local_file (artist_id, rel_path, present, owned)
    SELECT 1, printf('画师/manual-%05d.jpg', n), 1, 1 FROM numbers`);

  const order = [];
  const started = Promise.withResolvers();
  let announced = false;
  const fsOps = {
    ...fs,
    mkdirSync(directory, options) {
      if (!announced) {
        announced = true;
        order.push('backup-started');
        started.resolve();
      }
      return fs.mkdirSync(directory, options);
    },
  };
  const route = createBackupRoutes({
    db,
    dataDir,
    pathConfig: { status: () => ({ backupDir }) },
    clock: () => 1_700_000_000_000,
    fsOps,
  }).find((entry) => entry.method === 'POST' && entry.path === '/api/backup/run');

  let result;
  const completion = Promise.resolve().then(async () => {
    result = route.handler({});
    if (result instanceof Promise) result = await result;
    order.push('backup-complete');
    return result;
  });

  await started.promise;
  await new Promise((resolve) => setImmediate(() => {
    order.push('event-loop-turn');
    resolve();
  }));
  await completion;

  assert.deepEqual(
    order,
    ['backup-started', 'event-loop-turn', 'backup-complete'],
    '备份已开始后、完成前必须至少让出一次事件循环',
  );

  const item = listBackups({ backupDir }).items.find((entry) => entry.file === result.file);
  assert.ok(item);
  assert.equal(item.kind, 'manual');
  const saved = new DatabaseSync(result.file, { readOnly: true });
  try {
    assert.equal(saved.prepare('SELECT COUNT(*) AS n FROM local_file').get().n, 3001);
    assert.equal(
      saved.prepare("SELECT value FROM _backup_meta WHERE key = 'data_hash'").get().value,
      result.meta.dataHash,
    );
  } finally {
    saved.close();
  }
});
