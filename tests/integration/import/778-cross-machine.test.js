import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { startServer } from '../../helpers/server-contract.mjs';
import { exportDbToBackup, runImportViaHttp } from './_backup-import.js';
import { migrated } from './_database.js';

test('a local record retains an owned relative path under the destination configuration', async (t) => {
  const source = await migrated(t);
  source.exec(`
    INSERT INTO library_config(id, library_root, backup_dir)
      VALUES (1, 'C:/old-library', 'C:/old-backups')
      ON CONFLICT(id) DO UPDATE SET library_root = 'C:/old-library', backup_dir = 'C:/old-backups';
    INSERT INTO artist(id, status, source_names) VALUES (9, 'confirmed', '{}');
    INSERT INTO local_file(id, artist_id, rel_path, owned, present)
      VALUES (8, 9, 'artist\\picture.png', 1, 1);
  `);
  const file = await exportDbToBackup(t, source);

  const srv = await startServer(t, {
    prefix: 'r275-778-',
    prepare: async ({ dbFile }) => {
      const target = await migrated(t);
      target.exec(`INSERT INTO library_config(id, library_root, backup_dir)
        VALUES (1, 'D:/new-library', 'D:/new-backups')
        ON CONFLICT(id) DO UPDATE SET library_root = 'D:/new-library', backup_dir = 'D:/new-backups'`);
      target.exec('PRAGMA wal_checkpoint(TRUNCATE)');
      fs.copyFileSync(target.location(), dbFile);
    },
  });

  const { status } = await runImportViaHttp(srv, file);
  assert.equal(status.state, 'done', JSON.stringify(status));

  const db = srv.openDb({ readOnly: true });
  assert.deepEqual(
    { ...db.prepare('SELECT library_root, backup_dir FROM library_config WHERE id = 1').get() },
    { library_root: 'D:/new-library', backup_dir: 'D:/new-backups' },
  );
  assert.deepEqual(
    { ...db.prepare('SELECT rel_path, owned FROM local_file').get() },
    { rel_path: 'artist/picture.png', owned: 1 },
  );
});
