import { createHash } from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { startServer } from '../../helpers/server-contract.mjs';
import { MANAGED_TABLES, createBackupEnv, seedManagedData, sha256File } from './_backup-fixture.js';
import { createBackup } from '../../../src/server/backup/create.js';
import { computeDataHashFromDb } from '../../../src/server/backup/format.js';

function addLocalFiles(db, artistId, count) {
  db.exec(`WITH RECURSIVE numbers(n) AS (
      VALUES(1) UNION ALL SELECT n + 1 FROM numbers WHERE n < ${count}
    )
    INSERT INTO local_file (artist_id, rel_path, present, owned)
    SELECT ${artistId}, printf('画师/live-%05d.jpg', n), 1, 1 FROM numbers`);
}

test('781 真实 HTTP 手动大库备份在完成前回应健康请求，并保持开始时快照一致', async (t) => {
  // The fixture lists synthetic files. An offline root keeps the startup presence
  // scan from legitimately marking them missing between the sample and the POST.
  const srv = await startServer(t, { prefix: 'r275-bkp-781-live-', createLibraryRoot: false });
  const db = srv.openDb();
  const { artistId, roundId } = seedManagedData(db, { suffix: 'manual-http' });
  addLocalFiles(db, artistId, 15000);
  // Independent digest of this fixture's managed rows. Only its own round has
  // published works. Any open startup round belongs to the live service.
  const digest = createHash('sha256');
  db.exec('BEGIN');
  for (const table of [...MANAGED_TABLES].sort()) {
    const rows = table === 'crawl_round'
      ? db.prepare('SELECT * FROM crawl_round WHERE id = ?').all(roundId)
      : db.prepare('SELECT * FROM ' + table + ' ORDER BY rowid').all();
    digest.update(table + '\0' + JSON.stringify(rows) + '\n');
  }
  db.exec('ROLLBACK');
  const snapshotHash = digest.digest('hex');
  db.close();

  const running = srv.request('POST', '/api/backup/run');
  const healthResponse = await srv.request('GET', '/api/health');
  assert.equal(healthResponse.status, 200);

  const result = await running;
  assert.equal(result.status, 200, result.text);
  assert.equal(fs.existsSync(result.body.file), true);

  const saved = new DatabaseSync(result.body.file, { readOnly: true });
  try {
    assert.equal(saved.prepare('SELECT COUNT(*) AS n FROM local_file').get().n, 15001);
    assert.equal(
      saved.prepare("SELECT value FROM _backup_meta WHERE key = 'data_hash'").get().value,
      snapshotHash,
    );
  } finally {
    saved.close();
  }
});

test('781 大库手动备份发布失败不破坏原备份或残留 part，重试产物与原库摘要一致', async (t) => {
  const { db, backupDir } = await createBackupEnv(t);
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
