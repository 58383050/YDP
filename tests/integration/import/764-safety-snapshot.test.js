import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { startServer } from '../../helpers/server-contract.mjs';
import { backupDirOf, exportDbToBackup, runImportViaHttp } from './_backup-import.js';
import { migrated } from './_database.js';

test('confirm creates a restorable snapshot of the pre-merge database', async (t) => {
  const source = await migrated(t);
  source.exec("INSERT INTO artist(status) VALUES ('confirmed')");
  const file = await exportDbToBackup(t, source);

  const srv = await startServer(t, { prefix: 'r275-764-' });
  const backupDir = await backupDirOf(srv);
  const { status } = await runImportViaHttp(srv, file);
  assert.equal(status.state, 'done', JSON.stringify(status));

  const snapshotName = fs.readdirSync(backupDir).find((name) => name.endsWith('-import.sqlite'));
  assert.ok(snapshotName, 'should create -import.sqlite safety snapshot');
  const snapshot = new DatabaseSync(path.join(backupDir, snapshotName), { readOnly: true });
  try {
    assert.equal(snapshot.prepare('SELECT count(*) AS n FROM artist').get().n, 0);
  } finally {
    snapshot.close();
  }
  const db = srv.openDb({ readOnly: true });
  assert.equal(db.prepare('SELECT count(*) AS n FROM artist').get().n, 1);
});
