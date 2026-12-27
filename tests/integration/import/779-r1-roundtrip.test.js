import { waitForStartupRound } from '../../helpers/startup-round.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { startServer } from '../../helpers/server-contract.mjs';
import { exportDbToBackup, runImportViaHttp } from './_backup-import.js';
import { migrated } from './_database.js';

async function roundtrip(t, source, target, { files = [] } = {}) {
  const file = await exportDbToBackup(t, source);
  const srv = await startServer(t, {
    prefix: 'r275-779-r1-',
    prepare({ dbFile, libraryRoot }) {
      target.exec('PRAGMA wal_checkpoint(TRUNCATE)');
      fs.copyFileSync(target.location(), dbFile);
      for (const rel of files) {
        const abs = path.join(libraryRoot, rel);
        fs.mkdirSync(path.dirname(abs), { recursive: true });
        fs.writeFileSync(abs, Buffer.from([1, 2, 3]));
      }
    },
  });
  await waitForStartupRound(t, srv);
  // Finish indexing the fixture files before taking the import preview.
  const scan = await srv.request('POST', '/api/library/rescan');
  assert.equal(scan.status, 200, scan.text);
  assert.equal(scan.body.scan.frozen, false);
  const { preview, status } = await runImportViaHttp(srv, file);
  assert.equal(status.state, 'done', JSON.stringify({ preview, status }));
  assert.deepEqual(preview.conflicts, []);
  return { counts: preview.counts, db: srv.openDb({ readOnly: true }) };
}

test('same current name does not merge confirmed artists with distinct account IDs', async (t) => {
  const source = await migrated(t);
  const target = await migrated(t);
  for (const [db, uid] of [[source, '202'], [target, '101']]) {
    db.exec(`INSERT INTO artist(id, status) VALUES (1, 'confirmed');
      INSERT INTO artist_name(artist_id, kind, name) VALUES (1, 'current', 'Shared');
      INSERT INTO account(artist_id, platform, account_uid) VALUES (1, 'P', '${uid}');`);
  }
  const { counts, db } = await roundtrip(t, source, target, { files: ['artist/existing.png'] });
  assert.deepEqual(counts.artist, { added: 1, merged: 0 });
  const accounts = db.prepare('SELECT artist_id, account_uid FROM account ORDER BY account_uid').all();
  assert.deepEqual(accounts.map((account) => account.account_uid), ['101', '202']);
  assert.notEqual(accounts[0].artist_id, accounts[1].artist_id);
});

test('imports indistinguishable source versions as separate rows and preserves all file mappings', async (t) => {
  const source = await migrated(t);
  const target = await migrated(t);
  for (const db of [source, target]) {
    db.exec(`INSERT INTO artist(id, status) VALUES (1, 'confirmed');
      INSERT INTO account(artist_id, platform, account_uid) VALUES (1, 'Y', '101');
      INSERT INTO work(id, created_at) VALUES (1, 10);
      INSERT INTO work_source(work_id, source, source_pid) VALUES (1, 'Y', '88');`);
  }
  source.exec(`INSERT INTO work_version(id, work_id, source, source_pid, created_at)
      VALUES (1, 1, 'Y', '88', 20), (2, 1, 'Y', '88', 20);
    INSERT INTO local_file(artist_id, rel_path, version_id, owned)
      VALUES (1, 'artist/first.png', 1, 1), (1, 'artist/second.png', 2, 1);`);
  target.exec(`INSERT INTO work_version(id, work_id, source, source_pid, created_at)
      VALUES (1, 1, 'Y', '88', 10);
    INSERT INTO local_file(artist_id, rel_path, version_id, owned)
      VALUES (1, 'artist/existing.png', 1, 1);`);
  const { counts, db } = await roundtrip(t, source, target, { files: ['artist/existing.png'] });
  assert.deepEqual(counts.work_version, { added: 2, merged: 0 });
  const files = db.prepare('SELECT rel_path, version_id FROM local_file ORDER BY rel_path').all();
  assert.deepEqual(
    files.map((file) => [file.rel_path, file.version_id]),
    [['artist/existing.png', 1], ['artist/first.png', 2], ['artist/second.png', 3]],
  );
});

test('a closed round with no released works survives when referenced by similarity', async (t) => {
  const source = await migrated(t);
  const target = await migrated(t);
  source.exec(`INSERT INTO artist(id, status) VALUES (1, 'confirmed');
    INSERT INTO crawl_round(id, batch_id, kind, status, started_at, ended_at)
      VALUES (1, 'empty', 'incremental', 'closed', 1, 2);
    INSERT INTO similarity_round(artist_id, related_round_id, status, created_at)
      VALUES (1, 1, 'completed', 2);`);
  const { db } = await roundtrip(t, source, target);
  const link = db.prepare(`SELECT c.batch_id FROM similarity_round s
    JOIN crawl_round c ON c.id = s.related_round_id`).get();
  assert.equal(link.batch_id, 'empty');
  assert.equal(db.prepare('SELECT count(*) AS n FROM crawl_work').get().n, 0);
});
