// Seq 6 / GM-246: managed backups retain the captured-work tag evidence, including tag classes,
// rather than only the work/file shell. Both daily and manual backups use the same manager.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { startServer } from '../../helpers/server-contract.mjs';
import { createBackupEnv, MANAGED_TABLES, seedManagedData, waitForDailyBackup } from './_backup-fixture.js';

test('6 日备与手动备份完整保留 work_meta 标签及分类证据', async (t) => {
  const tagsJson = JSON.stringify({
    tags: ['surtr_(arknights)', 'arknights', 'solo', 'blue_sky'],
    types: {
      'surtr_(arknights)': 'artist',
      arknights: 'copyright',
      solo: 'general',
      blue_sky: 'general',
    },
  });
  const { dir, dataDir, libraryRoot, db, trackCleanup } = await createBackupEnv(t);
  const { workId } = seedManagedData(db, { suffix: 'tags' });
  db.prepare("UPDATE work_meta SET tags_json = ?, meta_source = 'Y', updated_at = 1700000001234 WHERE work_id = ?")
    .run(tagsJson, workId);
  db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
  db.close();

  const srv = await startServer(null, { dir, dataDir, libraryRoot });
  trackCleanup(() => srv.cleanup());
  assert.ok(MANAGED_TABLES.includes('work_meta'));

  const [daily] = await waitForDailyBackup(srv);
  const manualRes = await srv.request('POST', '/api/backup/run');
  assert.equal(manualRes.status, 200, manualRes.text);
  const manual = { file: manualRes.body.file, kind: 'manual' };

  for (const backup of [daily, manual]) {
    const copy = new DatabaseSync(backup.file, { readOnly: true });
    try {
      assert.deepEqual(
        { ...copy.prepare('SELECT tags_json, meta_source FROM work_meta WHERE work_id = ?').get(workId) },
        { tags_json: tagsJson, meta_source: 'Y' },
        `${path.basename(backup.file)} 备份必须逐字保留标签与分类`,
      );
    } finally {
      copy.close();
    }
  }
});
