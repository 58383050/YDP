import assert from 'node:assert/strict';
import test from 'node:test';
import { startServer } from '../../helpers/server-contract.mjs';
import { exportDbToBackup, runImportViaHttp } from './_backup-import.js';
import { migrated } from './_database.js';

test('an invalid name rolls back the previously inserted artist', async (t) => {
  const source = await migrated(t);
  const file = await exportDbToBackup(t, source, {
    mutateBackup(copy) {
      copy.exec('PRAGMA foreign_keys = OFF');
      copy.exec(`
        INSERT INTO artist(id, status, source_names) VALUES (41, 'confirmed', '{}');
        CREATE TABLE artist_name_tmp (
          id INTEGER PRIMARY KEY, artist_id INTEGER, name TEXT, kind TEXT, source TEXT, is_falsified INTEGER
        );
        INSERT INTO artist_name_tmp VALUES (42, 41, NULL, 'current', 'manual', 0);
        DROP TABLE artist_name;
        ALTER TABLE artist_name_tmp RENAME TO artist_name;
      `);
    },
  });

  const srv = await startServer(t, { prefix: 'r275-765-' });
  const { status } = await runImportViaHttp(srv, file);
  assert.equal(status.state, 'failed');
  assert.equal(status.error, 'import_bad_record');
  assert.deepEqual(status.badRecord, { table: 'artist_name', key: 42 });

  const db = srv.openDb({ readOnly: true });
  assert.equal(db.prepare('SELECT count(*) AS n FROM artist').get().n, 0);
});
