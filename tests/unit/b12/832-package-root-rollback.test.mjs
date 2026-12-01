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
  return { image: ['P', 'Y', 'D', 'K'], name: ['Y', 'D', 'P', 'K'], tag: ['Y', 'D', 'P', 'K'] };
}

function tree(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? [`${entry.name}/`, ...tree(full).map((child) => `${entry.name}\\${child}`)] : [entry.name];
  }).sort();
}

test('832 批内第二个旧目录缺失且包根已配置：失败后库、图库与包根均回到原名', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-832-package-'));
  const libraryRoot = path.join(dir, 'library');
  const packageRoot = path.join(dir, 'packages');
  fs.mkdirSync(path.join(libraryRoot, '旧名'), { recursive: true });
  fs.mkdirSync(path.join(libraryRoot, 'other-old'));
  fs.mkdirSync(path.join(packageRoot, '旧名'), { recursive: true });
  fs.writeFileSync(path.join(libraryRoot, '旧名', '144510338 p0.jpg'), 'first-original');
  fs.writeFileSync(path.join(libraryRoot, 'other-old', '144510339 p0 other-old.jpg'), 'second-original');
  fs.writeFileSync(path.join(packageRoot, '旧名', '旧名.mpkg'), 'first-package');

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
  library.repo.upsertFolder({ artistId: first, relPath: '旧名' });
  library.repo.upsertFile({ artistId: first, relPath: '旧名/144510338 p0.jpg', present: 1, owned: 1 });
  library.repo.upsertFolder({ artistId: second, relPath: 'other-old' });
  library.repo.upsertFile({ artistId: second, relPath: 'other-old/144510339 p0 other-old.jpg', present: 1, owned: 1 });

  identityRepo.setSourceName(first, 'k', '新标准名');
  identityRepo.setSourceName(first, 'd', '旧名');
  identityRepo.setCurrentName(first, '旧名', 'd');
  identityRepo.setSourceName(second, 'k', 'free-target');
  identityRepo.setSourceName(second, 'd', 'other-old');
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
    { artist_id: first, rel_path: '旧名' },
    { artist_id: second, rel_path: 'other-old' },
  ]);
  assert.deepEqual(probe.libraryEntries, ['旧名/', '旧名\\144510338 p0.jpg']);
  assert.deepEqual(probe.packageEntries, ['旧名/', '旧名\\旧名.mpkg']);
  assert.equal(fs.readFileSync(path.join(libraryRoot, '旧名', '144510338 p0.jpg'), 'utf8'), 'first-original');
  assert.equal(fs.readFileSync(path.join(packageRoot, '旧名', '旧名.mpkg'), 'utf8'), 'first-package');
  assert.equal(fs.existsSync(path.join(packageRoot, '新标准名')), false, '包根不得留下新标准名目录');
});
