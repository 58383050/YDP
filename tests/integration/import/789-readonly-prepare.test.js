import { legacyBackup } from '../_pre-045.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { startServer } from '../../helpers/server-contract.mjs';
import { exportDbToBackup } from './_backup-import.js';
import { migrated } from './_database.js';

test('preparation previews a real v31 backup without modifying the backup/current database', async (t) => {
  const old = await migrated(t);
  old.exec("INSERT INTO artist(id, status) VALUES (7, 'confirmed')");
  const file = await exportDbToBackup(t, old);
  const before = fs.readFileSync(file);

  const srv = await startServer(t, { prefix: 'r275-789-' });
  const prep1 = await srv.request('POST', '/api/import/prepare', { file });
  assert.equal(prep1.status, 200, prep1.text);
  assert.deepEqual(prep1.body.preview.counts.artist, { added: 1, merged: 0 });
  assert.deepEqual(fs.readFileSync(file), before);
  const db = srv.openDb({ readOnly: true });
  assert.equal(db.prepare('SELECT count(*) AS n FROM artist').get().n, 0);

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

  const prep2 = await srv.request('POST', '/api/import/prepare', { file: legacy });
  assert.equal(prep2.status, 200, prep2.text);
  assert.deepEqual(prep2.body.preview.counts.artist, { added: 1, merged: 0 });
  assert.deepEqual(fs.readFileSync(legacy), beforeUpgrade);
  assert.equal(db.prepare('SELECT count(*) AS n FROM artist').get().n, 0);
});
