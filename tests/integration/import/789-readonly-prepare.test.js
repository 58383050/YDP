import { legacyBackup } from '../_pre-045.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createBackup } from '../../../src/server/backup/create.js';
import { planImport } from '../../../src/server/import/plan.js';

test('preparation previews a real v31 backup without modifying the backup/current database', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-import-'));
  const current = new DatabaseSync(':memory:');
  const old = new DatabaseSync(':memory:');
  t.after(() => {
    current.close();
    old.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });
  migrate(current);
  migrate(old);
  old.exec("INSERT INTO artist(id, status) VALUES (7, 'confirmed')");
  const { file } = createBackup({ db: old, backupDir: dir, kind: 'manual' });
  const before = fs.readFileSync(file);
  const { preview } = planImport({ db: current, file });
  assert.deepEqual(preview.counts.artist, { added: 1, merged: 0 });
  assert.deepEqual(fs.readFileSync(file), before);
  assert.equal(current.prepare('SELECT count(*) AS n FROM artist').get().n, 0);
  assert.equal(current.isTransaction, false);

  const legacy = legacyBackup(file);
  const beforeUpgrade = fs.readFileSync(legacy);
  const legacyDb = new DatabaseSync(legacy, { readOnly: true });
  try {
    assert.equal(legacyDb.prepare('PRAGMA user_version').get().user_version, 31);
    assert.equal(legacyDb.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='site_port'").get(), undefined);
    const localColumns = legacyDb.prepare('SELECT name FROM pragma_table_info(?)').all('local_file').map(({ name }) => name);
    assert.equal(localColumns.includes('scan_stamp'), false, '真实 v31 无 050 列');
    const sourceColumns = legacyDb.prepare('SELECT name FROM pragma_table_info(?)').all('work_source').map(({ name }) => name);
    assert.deepEqual(
      sourceColumns.filter((name) => ['parent_id', 'has_children', 'image_count'].includes(name)),
      [],
      '真实 v31 无 051 列',
    );
  } finally {
    legacyDb.close();
  }
  assert.deepEqual(planImport({ db: current, file: legacy }).preview.counts.artist, { added: 1, merged: 0 });
  assert.deepEqual(fs.readFileSync(legacy), beforeUpgrade);
});
