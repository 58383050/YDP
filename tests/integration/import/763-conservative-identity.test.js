import assert from 'node:assert/strict';
import test from 'node:test';
import { mergeImport } from '../../../src/server/import/merge.js';
import { migrated } from './_database.js';

test('existing identity, name and historical marker survive old data', t => {
  const db = migrated(t);
  db.exec(`
    INSERT INTO artist(id,status) VALUES (1,'confirmed');
    INSERT INTO artist_name(artist_id,name,kind) VALUES (1,'Current','current');
    INSERT INTO account(artist_id,platform,account_uid) VALUES (1,'P','123');
    INSERT INTO work(id,created_at) VALUES (1,25);
    INSERT INTO work_source(work_id,source,source_pid) VALUES (1,'P','new');
    INSERT INTO dpy_marker VALUES (1,'P',1,50);
  `);
  mergeImport(db, {
    artist: [{ id: 100, status: 'pending_identity', source_names: '{}' }],
    artist_name: [{ id: 101, artist_id: 100, name: 'Old', kind: 'current', source: 'manual', is_falsified: 0 }],
    account: [{ id: 102, artist_id: 100, platform: 'P', account_uid: '123' }],
    artist_selection: [{ artist_id: 100 }],
    work: [{ id: 103, created_at: 10 }],
    work_source: [{ id: 104, work_id: 103, source: 'P', source_pid: 'old' }],
    dpy_marker: [{ artist_id: 100, platform: 'P', boundary_work_id: 103, updated_at: 10 }],
  });
  assert.equal(db.prepare('SELECT status FROM artist').get().status, 'confirmed');
  assert.deepEqual(db.prepare('SELECT kind,name FROM artist_name ORDER BY id').all().map(row => [row.kind, row.name]),
    [['current', 'Current'], ['alias', 'Old']]);
  assert.equal(db.prepare('SELECT artist_id FROM artist_selection').get().artist_id, 1);
  assert.equal(db.prepare('SELECT boundary_work_id FROM dpy_marker').get().boundary_work_id, 1);
});
