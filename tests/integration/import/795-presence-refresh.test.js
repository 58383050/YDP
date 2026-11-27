import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import test from 'node:test';
import { createBackup } from '../../../src/server/backup/create.js';
import { createLibraryRepository } from '../../../src/server/library/repository.js';
import { createPresence } from '../../../src/server/library/presence.js';
import { createImportWiring } from '../../../src/server/wiring/import-domain.js';
import { migrated } from './_database.js';

test('import completion runs the real presence check and keeps the missing owned record', async t => {
  const db = migrated(t);
  const source = migrated(t);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-presence-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  source.exec("INSERT INTO artist(id) VALUES (1); INSERT INTO local_file(artist_id,rel_path,present,owned) VALUES (1,'artist/absent.png',1,1)");
  const { file } = createBackup({ db: source, backupDir: dir, kind: 'manual' });
  const pathConfig = { root: () => dir, status: () => ({ backupDir: dir }) };
  const repo = createLibraryRepository(db);
  const presence = createPresence({ repo, pathConfig });
  const domain = createImportWiring({
    db, dataDir: dir, pathConfig, clock: Date.now,
    isBusy: () => false, resume: () => {}, onImported: presence.verifyPresence,
  });
  t.after(domain.shutdown);
  const route = name => domain.routes.find(entry => entry.path.endsWith('/' + name)).handler;
  const { requestId } = route('prepare')({ body: { file } });
  route('confirm')({ body: { requestId } });
  for (let i = 0; i < 50 && route('status')().state !== 'done'; i += 1) {
    await new Promise(resolve => setTimeout(resolve, 10));
  }
  assert.equal(route('status')().state, 'done');
  assert.deepEqual({ ...db.prepare('SELECT rel_path, owned, present FROM local_file').get() },
    { rel_path: 'artist/absent.png', owned: 1, present: 0 });
});
