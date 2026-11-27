import assert from 'node:assert/strict';
import test from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { migrate } from '../../../src/server/db.js';
import { createBackup } from '../../../src/server/backup/create.js';
import { createImportWiring } from '../../../src/server/wiring/import-domain.js';

test('confirm creates a restorable snapshot of the pre-merge database', async t => {
  const db = new DatabaseSync(':memory:');
  const source = new DatabaseSync(':memory:');
  const backupDir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-snapshot-'));
  t.after(() => {
    db.close();
    source.close();
    fs.rmSync(backupDir, { recursive: true, force: true });
  });
  migrate(db);
  migrate(source);
  source.exec("INSERT INTO artist(status) VALUES ('confirmed')");
  const { file } = createBackup({ db: source, backupDir, kind: 'manual' });
  const domain = createImportWiring({
    db, dataDir: backupDir, pathConfig: { status: () => ({ backupDir }) },
    clock: () => 50, isBusy: () => false, resume: () => {}, onImported: () => {},
  });
  t.after(domain.shutdown);
  const route = name => domain.routes.find(entry => entry.path === '/api/import/' + name).handler;
  const { requestId } = route('prepare')({ body: { file } });
  route('confirm')({ body: { requestId } });
  for (let i = 0; i < 50 && route('status')().state !== 'done'; i += 1) {
    await new Promise(resolve => setTimeout(resolve, 10));
  }
  assert.equal(route('status')().state, 'done');
  const snapshotName = fs.readdirSync(backupDir).find(name => name.endsWith('-import.sqlite'));
  assert.ok(snapshotName);
  const snapshot = new DatabaseSync(path.join(backupDir, snapshotName), { readOnly: true });
  try {
    assert.equal(snapshot.prepare('SELECT count(*) AS n FROM artist').get().n, 0);
  } finally {
    snapshot.close();
  }
  assert.equal(db.prepare('SELECT count(*) AS n FROM artist').get().n, 1);
});
