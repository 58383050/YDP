import assert from 'node:assert/strict';
import test from 'node:test';
import { mergeImport } from '../../../src/server/import/merge.js';
import { migrated } from './_database.js';

test('a local record retains an owned relative path under the destination configuration', t => {
  const db = migrated(t);
  db.exec("INSERT INTO library_config(id, library_root, backup_dir) VALUES (1,'D:/new-library','D:/new-backups')");
  mergeImport(db, {
    artist: [{ id: 9, status: 'confirmed', source_names: '{}' }],
    library_config: [{ id: 1, library_root: 'C:/old-library', backup_dir: 'C:/old-backups' }],
    local_file: [{ id: 8, artist_id: 9, rel_path: 'artist\\picture.png', owned: 1, present: 1 }],
  });
  assert.deepEqual({ ...db.prepare('SELECT library_root, backup_dir FROM library_config').get() },
    { library_root: 'D:/new-library', backup_dir: 'D:/new-backups' });
  assert.deepEqual({ ...db.prepare('SELECT rel_path, owned FROM local_file').get() },
    { rel_path: 'artist/picture.png', owned: 1 });
});
