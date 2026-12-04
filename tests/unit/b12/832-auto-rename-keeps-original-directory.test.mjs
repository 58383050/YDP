import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createLibraryWithScanner } from '../../integration/library/_library-with-scanner.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { openDatabase, migrate } from '../../../src/server/db.js';

function manualScheduler() {
  const queue = [];
  return {
    schedule: (fn) => queue.push(fn),
    flush: () => {
      while (queue.length) queue.shift()();
    },
  };
}

test('832 自动更名保留原图所在目录，不把旧图搬到新目录', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-832-'));
  const libraryRoot = path.join(dir, 'library');
  fs.mkdirSync(libraryRoot);
  const oldName = '旧画师';
  const newName = '新标准名';
  const oldDir = path.join(libraryRoot, oldName);
  const newDir = path.join(libraryRoot, newName);
  fs.mkdirSync(oldDir);
  fs.writeFileSync(path.join(oldDir, '144510338 p0 旧画师.jpg'), 'original-bytes');
  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  const identityRepo = createIdentityRepository(db);
  const scheduler = manualScheduler();
  const services = createLibraryWithScanner({
    db,
    identityRepo,
    config: { libraryRoot },
    schedule: scheduler.schedule,
    attributionRepo: null,
  });
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });

  const before = await services.scanner.scan();
  assert.deepEqual(before.added, [oldName], '夹具播种的图片必须进入真实扫描面');
  const artistId = identityRepo.listArtists()[0].id;
  const result = services.renamer.renameArtistFolder({ artistId, standardName: newName, oldNames: [oldName] });

  assert.equal(result.ok, true);
  assert.equal(result.renamed, true);
  assert.equal(result.from, oldName);
  assert.equal(result.to, newName);
  assert.deepEqual(fs.readdirSync(libraryRoot).sort(), [newName].sort());
  assert.equal(fs.existsSync(oldDir), false);
  assert.deepEqual(fs.readdirSync(newDir), ['144510338 p0 新标准名.jpg']);
  assert.equal(fs.readFileSync(path.join(newDir, '144510338 p0 新标准名.jpg'), 'utf8'), 'original-bytes');
});
