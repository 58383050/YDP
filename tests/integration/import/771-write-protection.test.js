import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createBackup } from '../../../src/server/backup/create.js';
import { createImportWiring } from '../../../src/server/wiring/import-domain.js';
import { migrated } from './_database.js';

test('a real filesystem failure creating the snapshot blocks the confirmed import', async t => {
  const db = migrated(t);
  const source = migrated(t);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-snapshot-failure-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  source.exec("INSERT INTO artist(status) VALUES ('confirmed')");
  const { file } = createBackup({ db: source, backupDir: dir, kind: 'manual' });
  const occupied = path.join(dir, 'occupied');
  fs.writeFileSync(occupied, 'This path is a file.');
  const domain = createImportWiring({
    db, dataDir: dir, pathConfig: { status: () => ({ backupDir: occupied }) },
    clock: Date.now, isBusy: () => false, resume: () => {}, onImported: () => {},
  });
  t.after(domain.shutdown);
  const route = name => domain.routes.find(entry => entry.path.endsWith('/' + name)).handler;
  const { requestId } = route('prepare')({ body: { file } });
  route('confirm')({ body: { requestId } });
  for (let i = 0; i < 50 && route('status')().state !== 'failed'; i += 1) {
    await new Promise(resolve => setTimeout(resolve, 10));
  }
  assert.equal(route('status')().error, 'import_snapshot_failed');
  assert.equal(db.prepare('SELECT count(*) AS n FROM artist').get().n, 0);
});
