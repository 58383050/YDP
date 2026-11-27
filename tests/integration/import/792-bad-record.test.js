import assert from 'node:assert/strict';
import test from 'node:test';
import { mergeImport } from '../../../src/server/import/merge.js';
import { migrated } from './_database.js';

test('a dangling logical reference identifies its record and rolls back imported rows', t => {
  const db = migrated(t);
  assert.throws(() => mergeImport(db, {
    artist: [{ id: 9, status: 'confirmed', source_names: '{}' }],
    local_file: [{ id: 40, artist_id: 555, rel_path: 'x', owned: 1, present: 1 }],
  }), error => {
    assert.deepEqual(error.badRecord, { table: 'local_file', key: 40 });
    return true;
  });
  assert.equal(db.prepare('SELECT count(*) AS n FROM artist').get().n, 0);
});
