// B12 M3 r15 F-06／F-07：包根深层内容保持原名；一层目录只规划、只删除一次。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createLibraryWithScanner } from '../../integration/library/_library-with-scanner.js';
import { planPackageLink } from '../../../src/server/library/package-link.js';

function tempDir(t, prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }));
  return dir;
}

test('832 r15 F-06 包根深层 .mpkg/.bin 搬入新根但内部名不变', (t) => {
  const dir = tempDir(t, 'r275-b12-832-r15-deep-');
  const packageRoot = path.join(dir, 'packages');
  fs.mkdirSync(path.join(packageRoot, 'Old', 'nested'), { recursive: true });
  fs.writeFileSync(path.join(packageRoot, 'Old', '101 p0 Old.mpkg'), 'package');
  fs.writeFileSync(path.join(packageRoot, 'Old', '101 p0 Old.bin'), 'binary');
  fs.writeFileSync(path.join(packageRoot, 'Old', 'nested', '101 p0 Old.bin'), 'deep');

  const plan = planPackageLink(fs, {
    packageRoot,
    sourceFolders: ['Old'],
    targetName: 'YNow',
    standardName: 'YNow',
    oldNames: ['Old'],
    exclusive: true,
  });

  const relTargets = plan.moves
    .map((move) => path.relative(packageRoot, move.to).split(path.sep).join('/'))
    .sort();
  assert.deepEqual(relTargets, [
    'YNow/101 p0 YNow.bin',
    'YNow/101 p0 YNow.mpkg',
    'YNow/nested/101 p0 Old.bin',
  ]);
  assert.deepEqual(
    plan.targetDirs.map((entry) => path.relative(packageRoot, entry).split(path.sep).join('/')).sort(),
    ['YNow', 'YNow/nested'],
  );
});

async function renameFixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-832-r15-once-'));
  const libraryRoot = path.join(dir, 'library');
  const oldRoot = path.join(libraryRoot, 'Old');
  fs.mkdirSync(path.join(oldRoot, 'one'), { recursive: true });
  fs.writeFileSync(path.join(oldRoot, '101 p0 Old.jpg'), 'top');
  fs.writeFileSync(path.join(oldRoot, 'one', '102 p0 Old.jpg'), 'group');
  const removals = [];
  const fsOps = {
    ...fs,
    rmdirSync(target) {
      if (target === path.join(oldRoot, 'one')) removals.push(fs.existsSync(target));
      fs.rmdirSync(target);
    },
  };
  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  const identityRepo = createIdentityRepository(db);
  const library = createLibraryWithScanner({ db, identityRepo, config: { libraryRoot }, fsOps, schedule: () => {} });
  await library.scanner.scan();
  return { libraryRoot, removals, library, identityRepo };
}

test('832 r15 F-07 一层目录只尝试删除一次', async (t) => {
  const ctx = await renameFixture(t);
  const artistId = ctx.identityRepo.listArtists()[0].id;

  const result = ctx.library.renamer.renameArtistFolderOnce({
    artistId, standardName: 'YNow', oldNames: ['Old'],
  });

  assert.equal(result.ok, true);
  assert.deepEqual(ctx.removals, [true]);
  assert.deepEqual(fs.readdirSync(ctx.libraryRoot), ['YNow']);
  assert.equal(fs.existsSync(path.join(ctx.libraryRoot, 'YNow', 'one', '102 p0 YNow.jpg')), true);
});
