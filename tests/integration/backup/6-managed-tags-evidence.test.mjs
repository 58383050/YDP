// Seq 6 / GM-246: managed backups retain the captured-work tag evidence, including tag classes,
// rather than only the work/file shell. Both daily and manual backups use the same manager.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createBackupEnv, seedManagedData } from './_backup-fixture.js';
import { createBackup } from '../../../src/server/backup/create.js';
import { MANAGED_TABLES } from '../../../src/server/backup/format.js';

test('6 日备与手动备份完整保留 work_meta 标签及分类证据', (t) => {
  const { db, backupDir } = createBackupEnv(t);
  const { workId } = seedManagedData(db, { suffix: 'tags' });
  const tagsJson = JSON.stringify({
    tags: ['surtr_(arknights)', 'arknights', 'solo', 'blue_sky'],
    types: {
      'surtr_(arknights)': 'artist',
      arknights: 'copyright',
      solo: 'general',
      blue_sky: 'general',
    },
  });
  db.prepare("UPDATE work_meta SET tags_json = ?, meta_source = 'Y', updated_at = 1700000001234 WHERE work_id = ?")
    .run(tagsJson, workId);
  assert.ok(MANAGED_TABLES.includes('work_meta'));

  const backups = [
    createBackup({ db, backupDir, kind: 'daily', now: () => 1_700_000_000_000 }),
    createBackup({ db, backupDir, kind: 'manual', now: () => 1_700_000_001_000 }),
  ];
  for (const backup of backups) {
    const copy = new DatabaseSync(backup.file, { readOnly: true });
    try {
      assert.deepEqual(
        { ...copy.prepare('SELECT tags_json, meta_source FROM work_meta WHERE work_id = ?').get(workId) },
        { tags_json: tagsJson, meta_source: 'Y' },
        `${backup.meta.kind} 备份必须逐字保留标签与分类`,
      );
    } finally {
      copy.close();
    }
  }
});
