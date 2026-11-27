import assert from 'node:assert/strict';
import test from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { mergeImport } from '../../../src/server/import/merge.js';

test('an invalid name rolls back the previously inserted artist', t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  migrate(db);
  const rows = {
    artist: [{ id: 41, status: 'confirmed', source_names: '{}' }],
    artist_name: [{ id: 42, artist_id: 41, name: null, kind: 'current', source: 'manual', is_falsified: 0 }],
  };
  assert.throws(() => mergeImport(db, rows), error => {
    assert.deepEqual(error.badRecord, { table: 'artist_name', key: 42 });
    return true;
  });
  assert.equal(db.prepare('SELECT count(*) AS n FROM artist').get().n, 0);
});
