import assert from 'node:assert/strict';
import test from 'node:test';
import { startServer } from '../../helpers/server-contract.mjs';
import { exportDbToBackup, runImportViaHttp } from './_backup-import.js';
import { migrated } from './_database.js';

test('import completion runs the real presence check and keeps the missing owned record', async (t) => {
  const source = await migrated(t);
  source.exec(`
    INSERT INTO artist(id) VALUES (1);
    INSERT INTO local_file(artist_id, rel_path, present, owned) VALUES (1, 'artist/absent.png', 1, 1);
  `);
  const file = await exportDbToBackup(t, source);

  const srv = await startServer(t, { prefix: 'r275-795-pres-' });
  const { status } = await runImportViaHttp(srv, file);
  assert.equal(status.state, 'done', JSON.stringify(status));

  const db = srv.openDb({ readOnly: true });
  assert.deepEqual(
    { ...db.prepare('SELECT rel_path, owned, present FROM local_file').get() },
    { rel_path: 'artist/absent.png', owned: 1, present: 0 },
  );
});
