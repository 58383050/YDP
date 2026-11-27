import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createBackup } from '../../../src/server/backup/create.js';
import { createImportWiring } from '../../../src/server/wiring/import-domain.js';
import { migrated } from './_database.js';

for (const fails of [false, true]) {
test(`seven ${fails ? 'failed' : 'successful'} imports keep five safety snapshots and leave daily backups alone`, async t => {
  const db = migrated(t);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-retention-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const source = migrated(t);
  if (fails) {
    const seed = (database, time, resolution) => {
      database.exec(`INSERT INTO work(id, created_at) VALUES (1, ${time});
        INSERT INTO work_source(work_id, source, source_pid) VALUES (1, 'Y', '88');
        INSERT INTO work_version(work_id, source, source_pid, resolution, created_at)
          VALUES (1, 'Y', '88', '${resolution}', ${time});`);
    };
    seed(db, 20, '200x200');
    seed(source, 10, '100x100');
  }
  const { file } = createBackup({ db: source, backupDir: dir, kind: 'manual' });
  const daily = createBackup({ db, backupDir: dir, kind: 'daily' }).file;
  let timestamp = 10;
  const domain = createImportWiring({
    db, dataDir: dir, pathConfig: { status: () => ({ backupDir: dir }) },
    clock: () => timestamp++, isBusy: () => false, resume: () => {}, onImported: () => {},
  });
  t.after(domain.shutdown);
  const route = name => domain.routes.find(entry => entry.path.endsWith('/' + name)).handler;
  const expectedState = fails ? 'failed' : 'done';
  for (let i = 0; i < 7; i += 1) {
    const { requestId } = route('prepare')({ body: { file } });
    route('confirm')({ body: { requestId } });
    for (let attempt = 0; attempt < 100 && route('status')().state !== expectedState; attempt += 1) {
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    assert.equal(route('status')().state, expectedState);
    if (fails) assert.equal(route('status')().error, 'import_conflict');
  }
  assert.equal(fs.readdirSync(dir).filter(name => name.endsWith('-import.sqlite')).length, 5);
  assert.ok(fs.existsSync(daily));
});
}
