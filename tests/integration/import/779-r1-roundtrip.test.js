import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createBackup } from '../../../src/server/backup/create.js';
import { mergeImport } from '../../../src/server/import/merge.js';
import { planImport } from '../../../src/server/import/plan.js';
import { migrated } from './_database.js';

function roundtrip(t, source, target) {
  const backupDir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-import-r1-'));
  t.after(() => fs.rmSync(backupDir, { recursive: true, force: true }));
  const { file } = createBackup({ db: source, backupDir, kind: 'manual' });
  const { rows, preview } = planImport({ db: target, file });
  assert.deepEqual(preview.conflicts, []);
  mergeImport(target, rows);
  return preview.counts;
}

test('same current name does not merge confirmed artists with distinct account IDs', t => {
  const source = migrated(t);
  const target = migrated(t);
  for (const [db, uid] of [[source, '202'], [target, '101']]) {
    db.exec(`INSERT INTO artist(id, status) VALUES (1, 'confirmed');
      INSERT INTO artist_name(artist_id, kind, name) VALUES (1, 'current', 'Shared');
      INSERT INTO account(artist_id, platform, account_uid) VALUES (1, 'P', '${uid}');`);
  }
  const counts = roundtrip(t, source, target);
  assert.deepEqual(counts.artist, { added: 1, merged: 0 });
  const accounts = target.prepare('SELECT artist_id, account_uid FROM account ORDER BY account_uid').all();
  assert.deepEqual(accounts.map(account => account.account_uid), ['101', '202']);
  assert.notEqual(accounts[0].artist_id, accounts[1].artist_id);
});

test('imports indistinguishable source versions as separate rows and preserves all file mappings', t => {
  const source = migrated(t);
  const target = migrated(t);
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
  const counts = roundtrip(t, source, target);
  assert.deepEqual(counts.work_version, { added: 2, merged: 0 });
  const files = target.prepare('SELECT rel_path, version_id FROM local_file ORDER BY rel_path').all();
  assert.deepEqual(files.map(file => [file.rel_path, file.version_id]),
    [['artist/existing.png', 1], ['artist/first.png', 2], ['artist/second.png', 3]]);
});

test('a closed round with no released works survives when referenced by similarity', t => {
  const source = migrated(t);
  const target = migrated(t);
  source.exec(`INSERT INTO artist(id, status) VALUES (1, 'confirmed');
    INSERT INTO crawl_round(id, batch_id, kind, status, started_at, ended_at)
      VALUES (1, 'empty', 'incremental', 'closed', 1, 2);
    INSERT INTO similarity_round(artist_id, related_round_id, status, created_at)
      VALUES (1, 1, 'completed', 2);`);
  roundtrip(t, source, target);
  const link = target.prepare(`SELECT c.batch_id FROM similarity_round s
    JOIN crawl_round c ON c.id = s.related_round_id`).get();
  assert.equal(link.batch_id, 'empty');
  assert.equal(target.prepare('SELECT count(*) AS n FROM crawl_work').get().n, 0);
});
