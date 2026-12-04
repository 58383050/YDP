import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createLibraryWithScanner } from '../../integration/library/_library-with-scanner.js';
import { createStartupArtistRename } from '../../../src/server/wiring/artist-rename.js';

function fixture(t, { fsOps = fs } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-946-r10-'));
  const libraryRoot = path.join(dir, 'library');
  const packageRoot = path.join(dir, 'package');
  fs.mkdirSync(libraryRoot);
  fs.mkdirSync(packageRoot);
  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  const identityRepo = createIdentityRepository(db);
  const library = createLibraryWithScanner({
    db, identityRepo, config: { libraryRoot }, schedule: () => {}, attributionRepo: null, fsOps,
  });
  library.pathConfig.setPackageRoot(packageRoot);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return { dir, libraryRoot, packageRoot, db, identityRepo, library };
}

async function seed(ctx, folder, files, packages = []) {
  for (const [name, bytes] of Object.entries(files)) {
    const target = path.join(ctx.libraryRoot, folder, name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, bytes);
  }
  for (const [name, bytes] of Object.entries(packages)) {
    const target = path.join(ctx.packageRoot, folder, name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, bytes);
  }
  await ctx.library.scanner.scan();
  return ctx.identityRepo.listArtists().find(
    (artist) => ctx.identityRepo.currentName(artist.id) === folder,
  ).id;
}

function presentNames(name) {
  return async () => ({
    ok: true,
    names: [{ source: 'P', name }],
    uid: '88',
    observation: { verdict: 'present', reason: 'user_id_match' },
  });
}

test('946 r10 F-05 搬移失败只回滚一次并保留真实占用原因', async (t) => {
  const failingFs = {
    ...fs,
    renameSync(from, to) {
      if (from.endsWith('102 p0 Old.jpg') && to.endsWith('102 p0 P_new.jpg')) {
        const error = new Error('occupied_subdir_file');
        error.code = 'EPERM';
        throw error;
      }
      return fs.renameSync(from, to);
    },
  };
  const ctx = fixture(t, { fsOps: failingFs });
  const artistId = await seed(
    ctx,
    'Old',
    { '101 p0 Old.jpg': 'gallery', 'sub/102 p0 Old.jpg': 'sub' },
    { '101 p0 Old.mpkg': 'pkg', '102 p0 Old.bin': 'bin' },
  );
  const events = [];
  const job = createStartupArtistRename({
    markUnavailable: () => {},
    identityRepo: ctx.identityRepo,
    library: ctx.library,
    resolveNames: presentNames('P_new'),
    exists: async () => ({ verdict: 'present' }),
    publish: (event) => events.push(event),
  });

  const result = await job.run();

  assert.equal(result.renamed, 0);
  assert.deepEqual(result.skipped.map((item) => item.reason), ['occupied_subdir_file']);
  assert.equal(String(result.skipped[0].reason).includes('undo_failed'), false);
  assert.deepEqual(fs.readdirSync(ctx.libraryRoot).sort(), ['Old']);
  assert.equal(fs.readFileSync(path.join(ctx.libraryRoot, 'Old', '101 p0 Old.jpg'), 'utf8'), 'gallery');
  assert.equal(fs.readFileSync(path.join(ctx.libraryRoot, 'Old', 'sub', '102 p0 Old.jpg'), 'utf8'), 'sub');
  assert.equal(fs.existsSync(path.join(ctx.libraryRoot, 'P_new')), false);
  assert.deepEqual(fs.readdirSync(ctx.packageRoot).sort(), ['Old']);
  assert.equal(fs.existsSync(path.join(ctx.packageRoot, 'Old', '101 p0 Old.mpkg')), true);
  assert.equal(fs.existsSync(path.join(ctx.packageRoot, 'Old', '102 p0 Old.bin')), true);
  assert.equal(ctx.library.repo.getFolder(artistId).rel_path, 'Old');
  assert.equal(ctx.identityRepo.currentName(artistId), 'Old');
  assert.deepEqual(events, []);
});

test('946 r10 F-06 深层子目录整体搬入新根，旧根消失且扫描不再收录', async (t) => {
  const ctx = fixture(t);
  const artistId = await seed(ctx, 'Old', {
    '101 p0 Old.jpg': 'top',
    'sub/103 p0 Old.jpg': 'one-level',
    'sub/deep/104 p0 Old.jpg': 'deep',
  });
  const job = createStartupArtistRename({
    markUnavailable: () => {},
    identityRepo: ctx.identityRepo,
    library: ctx.library,
    resolveNames: presentNames('P_new'),
    exists: async () => ({ verdict: 'present' }),
  });

  const result = await job.run();

  assert.deepEqual(result, { renamed: 1, skipped: [] });
  assert.deepEqual(fs.readdirSync(ctx.libraryRoot).sort(), ['P_new']);
  assert.equal(fs.existsSync(path.join(ctx.libraryRoot, 'Old')), false);
  assert.equal(fs.readFileSync(path.join(ctx.libraryRoot, 'P_new', '101 p0 P_new.jpg'), 'utf8'), 'top');
  assert.equal(fs.readFileSync(path.join(ctx.libraryRoot, 'P_new', 'sub', '103 p0 P_new.jpg'), 'utf8'), 'one-level');
  assert.equal(
    fs.readFileSync(path.join(ctx.libraryRoot, 'P_new', 'sub', 'deep', '104 p0 Old.jpg'), 'utf8'),
    'deep',
  );
  const scan = await ctx.library.scanner.scan();
  assert.equal(scan.added.includes('Old'), false);
  assert.deepEqual(ctx.library.repo.listFolders().map((folder) => folder.rel_path), ['P_new']);
  assert.equal(ctx.identityRepo.currentName(artistId), 'P_new');
});

test('946 r10 F-06 旧根无法移除时整次回滚，不产生新旧两个画师目录', async (t) => {
  const failingFs = {
    ...fs,
    rmdirSync(target) {
      if (path.basename(target) === 'Old') {
        const error = new Error('old_root_busy');
        error.code = 'EPERM';
        throw error;
      }
      return fs.rmdirSync(target);
    },
  };
  const ctx = fixture(t, { fsOps: failingFs });
  const artistId = await seed(ctx, 'Old', {
    '101 p0 Old.jpg': 'top',
    'sub/103 p0 Old.jpg': 'one-level',
    'sub/deep/104 p0 Old.jpg': 'deep',
  });
  const job = createStartupArtistRename({
    markUnavailable: () => {},
    identityRepo: ctx.identityRepo,
    library: ctx.library,
    resolveNames: presentNames('P_new'),
    exists: async () => ({ verdict: 'present' }),
  });

  const result = await job.run();

  assert.equal(result.renamed, 0);
  assert.deepEqual(result.skipped.map((item) => item.reason), ['old_root_busy']);
  assert.deepEqual(fs.readdirSync(ctx.libraryRoot).sort(), ['Old']);
  assert.equal(fs.existsSync(path.join(ctx.libraryRoot, 'P_new')), false);
  assert.equal(fs.readFileSync(path.join(ctx.libraryRoot, 'Old', '101 p0 Old.jpg'), 'utf8'), 'top');
  assert.equal(fs.readFileSync(path.join(ctx.libraryRoot, 'Old', 'sub', '103 p0 Old.jpg'), 'utf8'), 'one-level');
  assert.equal(fs.readFileSync(path.join(ctx.libraryRoot, 'Old', 'sub', 'deep', '104 p0 Old.jpg'), 'utf8'), 'deep');
  assert.equal(ctx.library.repo.getFolder(artistId).rel_path, 'Old');
  assert.equal(ctx.identityRepo.currentName(artistId), 'Old');
});
