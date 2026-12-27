import assert from 'node:assert/strict';
import test from 'node:test';
import { startServer } from '../../helpers/server-contract.mjs';
import { exportDbToBackup, runImportViaHttp } from './_backup-import.js';
import { migrated } from './_database.js';

test('a dangling logical reference identifies its record and rolls back imported rows', async (t) => {
  const source = await migrated(t);
  const file = await exportDbToBackup(t, source, {
    mutateBackup(copy) {
      copy.exec('PRAGMA foreign_keys = OFF');
      copy.exec(`
        INSERT INTO artist(id, status, source_names) VALUES (9, 'confirmed', '{}');
        INSERT INTO local_file(id, artist_id, rel_path, owned, present) VALUES (40, 555, 'x', 1, 1);
      `);
    },
  });

  const srv = await startServer(t, { prefix: 'r275-792-' });
  const { status } = await runImportViaHttp(srv, file);
  assert.equal(status.state, 'failed');
  assert.equal(status.error, 'import_bad_record');
  assert.deepEqual(status.badRecord, { table: 'local_file', key: 40 });

  const db = srv.openDb({ readOnly: true });
  assert.equal(db.prepare('SELECT count(*) AS n FROM artist').get().n, 0);
});
