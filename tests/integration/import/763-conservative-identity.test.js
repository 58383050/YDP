import assert from 'node:assert/strict';
import test from 'node:test';
import { startServer } from '../../helpers/server-contract.mjs';
import { exportDbToBackup, runImportViaHttp } from './_backup-import.js';
import { migrated } from './_database.js';

test('existing identity, name and historical marker survive old data', async (t) => {
  const source = await migrated(t);
  source.exec(`
    INSERT INTO artist(id,status) VALUES (100,'pending_identity');
    INSERT INTO artist_name(id,artist_id,name,kind,source,is_falsified) VALUES (101,100,'Old','current','manual',0);
    INSERT INTO account(id,artist_id,platform,account_uid) VALUES (102,100,'P','123');
    INSERT INTO artist_selection(artist_id) VALUES (100);
    INSERT INTO work(id,created_at) VALUES (103,10);
    INSERT INTO work_source(id,work_id,source,source_pid) VALUES (104,103,'P','old');
    INSERT INTO dpy_marker VALUES (100,'P',103,10);
  `);
  const file = await exportDbToBackup(t, source);
  const srv = await startServer(t, {
    prefix: 'r275-763-',
    prepare: async ({ dbFile }) => {
      const target = await migrated(t);
      target.exec(`
        INSERT INTO artist(id,status) VALUES (1,'confirmed');
        INSERT INTO artist_name(artist_id,name,kind) VALUES (1,'Current','current');
        INSERT INTO account(artist_id,platform,account_uid) VALUES (1,'P','123');
        INSERT INTO work(id,created_at) VALUES (1,25);
        INSERT INTO work_source(work_id,source,source_pid) VALUES (1,'P','new');
        INSERT INTO dpy_marker VALUES (1,'P',1,50);
      `);
      target.exec('PRAGMA wal_checkpoint(TRUNCATE)');
      const fs = await import('node:fs');
      fs.copyFileSync(target.location(), dbFile);
    },
  });

  const { preview, status } = await runImportViaHttp(srv, file);
  assert.equal(status.state, 'done', JSON.stringify({ preview, status }));

  const db = srv.openDb({ readOnly: true });
  assert.equal(db.prepare('SELECT status FROM artist').get().status, 'confirmed');
  assert.deepEqual(
    db.prepare('SELECT kind,name FROM artist_name ORDER BY id').all().map((row) => [row.kind, row.name]),
    [['current', 'Current'], ['alias', 'Old']],
  );
  assert.equal(db.prepare('SELECT artist_id FROM artist_selection').get().artist_id, 1);
  assert.equal(db.prepare('SELECT boundary_work_id FROM dpy_marker').get().boundary_work_id, 1);
});
