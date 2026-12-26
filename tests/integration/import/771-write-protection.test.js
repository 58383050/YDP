import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { startServer } from '../../helpers/server-contract.mjs';
import { exportDbToBackup, runImportViaHttp } from './_backup-import.js';
import { migrated } from './_database.js';

test('a real filesystem failure creating the snapshot blocks the confirmed import', async (t) => {
  const source = await migrated(t);
  source.exec("INSERT INTO artist(status) VALUES ('confirmed')");
  const file = await exportDbToBackup(t, source);

  const srv = await startServer(t, { prefix: 'r275-771-' });
  const customBackupDir = path.join(srv.dir, 'occupied-backup');
  fs.mkdirSync(customBackupDir);
  const setDir = await srv.request('POST', '/api/library/backup-dir', { dir: customBackupDir });
  assert.equal(setDir.status, 200, setDir.text);

  const prep = await srv.request('POST', '/api/import/prepare', { file });
  assert.equal(prep.status, 200, prep.text);

  // Replace the configured backup directory with a regular file so snapshot creation fails on disk.
  fs.rmSync(customBackupDir, { recursive: true, force: true });
  fs.writeFileSync(customBackupDir, 'This path is a file.');

  const conf = await srv.request('POST', '/api/import/confirm', { requestId: prep.body.requestId });
  assert.equal(conf.status, 200, conf.text);

  const deadline = Date.now() + 10000;
  let status;
  do {
    const res = await srv.request('GET', '/api/import/status');
    status = res.body;
    if (status.state === 'failed' || status.state === 'done') break;
    await new Promise((resolve) => setTimeout(resolve, 15));
  } while (Date.now() < deadline);

  assert.equal(status.state, 'failed');
  assert.equal(status.error, 'import_snapshot_failed');
  const db = srv.openDb({ readOnly: true });
  assert.equal(db.prepare('SELECT count(*) AS n FROM artist').get().n, 0);
  void runImportViaHttp;
});
