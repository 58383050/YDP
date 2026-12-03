import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createLibraryServices } from '../../../src/server/library/routes.js';
import { createRoutes } from '../../../src/server/http/routes.js';
import { createUiPrefs } from '../../../src/server/crawl/ui-prefs.js';

function prioritySeedForRename(db) {
  db.prepare("UPDATE source_adapter SET state = 'active' WHERE source = 'K'").run();
  for (const dimension of ['image', 'name', 'tag']) {
    db.prepare('INSERT INTO source_priority (dimension, source, position) VALUES (?, ?, ?)').run(dimension, 'K', 3);
  }
  return { image: ['Y', 'P', 'D', 'K'], name: ['Y', 'D', 'P', 'K'], tag: ['Y', 'P', 'D', 'K'] };
}

function tree(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? [`${entry.name}/`, ...tree(full).map((child) => `${entry.name}\\${child}`)] : [entry.name];
  }).sort();
}

test('832 多层包目录整批回滚时自建空目录树须逐层清除', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-832-nested-'));
  const libraryRoot = path.join(dir, 'library');
  const packageRoot = path.join(dir, 'packages');
  const nested = path.join('book', 'part', 'page');
  const galleryHex = 'ffd800bc0178ffd9';
  const packageHex = { mpkg: '504b00e9ff019e', bin: '0000ffb14810' };
  fs.mkdirSync(path.join(libraryRoot, 'FirstOld'), { recursive: true });
  fs.mkdirSync(path.join(libraryRoot, 'other-old'));
  fs.mkdirSync(path.join(packageRoot, 'FirstOld', nested), { recursive: true });
  fs.writeFileSync(path.join(libraryRoot, 'FirstOld', '912341 p0.jpg'), Buffer.from(galleryHex, 'hex'));
  fs.writeFileSync(path.join(libraryRoot, 'other-old', 'other.jpg'), 'second-original');
  for (const [ext, bytes] of Object.entries(packageHex)) {
    fs.writeFileSync(path.join(packageRoot, 'FirstOld', nested, `912341 p0 FirstOld.${ext}`), Buffer.from(bytes, 'hex'));
  }

  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  const identityRepo = createIdentityRepository(db);
  const library = createLibraryServices({ db, identityRepo, config: { libraryRoot }, schedule: () => {} });
  library.pathConfig.setPackageRoot(packageRoot);
  const first = identityRepo.createArtist({ status: 'confirmed' });
  const second = identityRepo.createArtist({ status: 'confirmed' });
  library.repo.upsertFolder({ artistId: first, relPath: 'FirstOld' });
  library.repo.upsertFile({ artistId: first, relPath: 'FirstOld/912341 p0.jpg', present: 1, owned: 1 });
  library.repo.upsertFolder({ artistId: second, relPath: 'other-old' });
  library.repo.upsertFile({ artistId: second, relPath: 'other-old/other.jpg', present: 1, owned: 1 });
  identityRepo.setSourceName(first, 'd', 'FirstOld');
  identityRepo.setSourceName(first, 'k', 'FirstNew');
  identityRepo.setCurrentName(first, 'FirstOld', 'd');
  identityRepo.setSourceName(second, 'd', 'other-old');
  identityRepo.setSourceName(second, 'k', 'LateNew');
  identityRepo.setCurrentName(second, 'other-old', 'd');
  const seeded = prioritySeedForRename(db);

  const routes = createRoutes({
    repo: identityRepo,
    library,
    health: { repo: {} },
    stream: { publish() {}, close() {} },
    publishPanel() {},
    societies: null,
    logJournal: {}, logQuery: {}, logDiagnostics: {},
    crawlQueue: {}, portObserver: null,
    crawlRepo: {}, crawlVersions: { listByWork: () => [] },
    db, clock: () => 0,
    review: {}, ai: {},
    platformRepo: {}, platformLogin: { shutdown() {} }, platformClient: () => ({}),
    dpyComputation: { mark: () => ({}) },
    waterfallDomain: { repository: { previewFacts: () => null } },
    similarityDrive: null,
    prefs: createUiPrefs(db),
  }, { getServer: () => ({ close() {} }), getInflight: () => 0 });
  const save = routes.find((route) => route.method === 'PUT' && route.path === '/api/settings/source-priorities');

  fs.rmSync(path.join(libraryRoot, 'other-old'), { recursive: true });
  let error = null;
  try {
    await save.handler({ body: { image: seeded.image, name: ['K', 'Y', 'D', 'P'], tag: seeded.tag } });
  } catch (err) {
    error = err;
  }

  const probe = {
    error: error?.message,
    folders: db.prepare('SELECT artist_id, rel_path FROM artist_folder ORDER BY artist_id').all()
      .map(({ artist_id, rel_path }) => ({ artist_id, rel_path })),
    libraryEntries: tree(libraryRoot),
    packageEntries: tree(packageRoot),
  };
  console.log(JSON.stringify(probe));
  assert.match(probe.error, /ENOENT/);
  assert.deepEqual(probe.folders, [
    { artist_id: first, rel_path: 'FirstOld' },
    { artist_id: second, rel_path: 'other-old' },
  ]);
  assert.deepEqual(probe.libraryEntries, ['FirstOld/', 'FirstOld\\912341 p0.jpg']);
  assert.deepEqual(probe.packageEntries, [
    'FirstOld/',
    `FirstOld\\book/`,
    `FirstOld\\book\\part/`,
    `FirstOld\\book\\part\\page/`,
    `FirstOld\\book\\part\\page\\912341 p0 FirstOld.bin`,
    `FirstOld\\book\\part\\page\\912341 p0 FirstOld.mpkg`,
  ]);
  assert.equal(fs.readFileSync(path.join(libraryRoot, 'FirstOld', '912341 p0.jpg')).toString('hex'), galleryHex);
  for (const [ext, bytes] of Object.entries(packageHex)) {
    assert.equal(fs.readFileSync(path.join(packageRoot, 'FirstOld', nested, `912341 p0 FirstOld.${ext}`)).toString('hex'), bytes);
  }
});
