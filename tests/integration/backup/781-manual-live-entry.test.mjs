import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createBackupEnv, seedManagedData, sha256File, startTestServer } from './_backup-fixture.js';
import { createBackup } from '../../../src/server/backup/create.js';
import { createBackupRoutes } from '../../../src/server/backup/routes.js';
import { computeDataHashFromDb } from '../../../src/server/backup/format.js';

function addLocalFiles(db, artistId, count) {
  db.exec(`WITH RECURSIVE numbers(n) AS (
      VALUES(1) UNION ALL SELECT n + 1 FROM numbers WHERE n < ${count}
    )
    INSERT INTO local_file (artist_id, rel_path, present, owned)
    SELECT ${artistId}, printf('画师/live-%05d.jpg', n), 1, 1 FROM numbers`);
}

test('781 真实 HTTP 手动大库备份在完成前回应健康请求，并保持开始时快照一致', async (t) => {
  const { db, dataDir, backupDir } = createBackupEnv(t);
  const { artistId } = seedManagedData(db, { suffix: 'manual-http' });
  addLocalFiles(db, artistId, 3000);
  const snapshotHash = computeDataHashFromDb(db);

  const started = Promise.withResolvers();
  let announced = false;
  const fsOps = {
    ...fs,
    mkdirSync(directory, options) {
      const result = fs.mkdirSync(directory, options);
      if (!announced && path.resolve(directory) === path.resolve(backupDir)) {
        announced = true;
        started.resolve();
      }
      return result;
    },
  };
  const backupRoute = createBackupRoutes({
    db,
    dataDir,
    pathConfig: { status: () => ({ backupDir }) },
    clock: () => 1_700_000_000_000,
    fsOps,
  }).find((entry) => entry.method === 'POST' && entry.path === '/api/backup/run');

  let backupServerDone = false;
  const base = await startTestServer(t, [
    {
      method: 'POST',
      path: '/api/backup/run',
      handler: async (context) => {
        try {
          return await backupRoute.handler(context);
        } finally {
          backupServerDone = true;
        }
      },
    },
    { method: 'GET', path: '/api/health', handler: () => ({ status: 'ok' }) },
  ]);

  const running = fetch(`${base}/api/backup/run`, { method: 'POST' }).then(async (response) => ({
    status: response.status,
    body: await response.json(),
  }));
  await started.promise;

  const healthResponse = await fetch(`${base}/api/health`);
  assert.equal(healthResponse.status, 200);
  assert.equal(
    backupServerDone,
    false,
    '大库手动备份仍在进行时，真实 HTTP 健康请求必须先得到响应',
  );

  db.prepare("INSERT INTO artist (source_names, status) VALUES ('{}', 'confirmed')").run();
  const result = await running;
  assert.equal(result.status, 200);
  assert.equal(fs.existsSync(result.body.file), true);

  const saved = new DatabaseSync(result.body.file, { readOnly: true });
  try {
    assert.equal(saved.prepare('SELECT COUNT(*) AS n FROM local_file').get().n, 3001);
    assert.equal(
      saved.prepare("SELECT value FROM _backup_meta WHERE key = 'data_hash'").get().value,
      snapshotHash,
    );
  } finally {
    saved.close();
  }
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM artist').get().n, 2);
});

test('781 大库手动备份发布失败不破坏原备份或残留 part，重试产物与原库摘要一致', (t) => {
  const { db, backupDir } = createBackupEnv(t);
  const { artistId } = seedManagedData(db, { suffix: 'manual-retry' });
  addLocalFiles(db, artistId, 3000);
  const first = createBackup({ db, backupDir, now: () => 1_700_000_000_000 });
  const beforeFailure = fs.readdirSync(backupDir).sort();

  const failingFs = {
    ...fs,
    renameSync(from, to) {
      if (path.basename(from).startsWith('.part-') && to.endsWith('.sqlite')) {
        throw Object.assign(new Error('publish denied'), { code: 'EACCES' });
      }
      fs.renameSync(from, to);
    },
  };
  assert.throws(
    () => createBackup({ db, backupDir, fsOps: failingFs, now: () => 1_700_000_001_000 }),
    (error) => error.code === 'backup_write_failed' && error.cause?.code === 'EACCES',
  );
  assert.deepEqual(fs.readdirSync(backupDir).sort(), beforeFailure);
  assert.equal(fs.readdirSync(backupDir).some((name) => name.startsWith('.part-')), false);

  const restored = createBackup({ db, backupDir, now: () => 1_700_000_002_000 });
  assert.equal(fs.readdirSync(backupDir).length, 2);
  assert.equal(restored.meta.dataHash, computeDataHashFromDb(db));
  assert.equal(restored.sha256, sha256File(restored.file));
  const saved = new DatabaseSync(restored.file, { readOnly: true });
  try {
    assert.equal(saved.prepare('SELECT COUNT(*) AS n FROM local_file').get().n, 3001);
  } finally {
    saved.close();
  }
  assert.ok(fs.existsSync(first.file));
  assert.notEqual(first.file, restored.file);
});
