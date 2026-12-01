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

test('832 两画师同批改名时第二个旧目录缺失：整批回滚，库与磁盘一致', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-832-atomic-'));
  const libraryRoot = path.join(dir, 'library');
  fs.mkdirSync(libraryRoot);
  fs.mkdirSync(path.join(libraryRoot, '旧名'));
  fs.writeFileSync(path.join(libraryRoot, '旧名', '144510338 p0.jpg'), 'first-original');
  fs.mkdirSync(path.join(libraryRoot, 'other-old'));
  fs.writeFileSync(path.join(libraryRoot, 'other-old', '144510339 p0 other-old.jpg'), 'second-original');
  fs.mkdirSync(path.join(libraryRoot, 'occupied-target'));
  fs.writeFileSync(path.join(libraryRoot, 'occupied-target', 'kept.jpg'), 'occupied');

  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  const identityRepo = createIdentityRepository(db);
  const library = createLibraryServices({ db, identityRepo, config: { libraryRoot }, schedule: () => {} });
  const first = identityRepo.createArtist({ status: 'confirmed' });
  const second = identityRepo.createArtist({ status: 'confirmed' });
  library.repo.upsertFolder({ artistId: first, relPath: '旧名' });
  library.repo.upsertFile({ artistId: first, relPath: '旧名/144510338 p0.jpg', present: 1, owned: 1 });
  library.repo.upsertFolder({ artistId: second, relPath: 'other-old' });
  library.repo.upsertFile({ artistId: second, relPath: 'other-old/144510339 p0 other-old.jpg', present: 1, owned: 1 });

  identityRepo.setSourceName(first, 'd', '旧名');
  identityRepo.setSourceName(first, 'p', '新标准名');
  identityRepo.setCurrentName(first, '旧名', 'd');
  identityRepo.setSourceName(first, 'k', '新标准名');
  identityRepo.setSourceName(second, 'd', 'other-old');
  identityRepo.setCurrentName(second, 'other-old', 'd');
  identityRepo.setSourceName(second, 'k', 'free-target');
  const seeded = prioritySeedForRename(db);

  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });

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

  const pathBefore = '旧名/144510338 p0.jpg';
  const registered = library.repo.getFile(first, pathBefore);
  console.log(JSON.stringify({
    error: error?.message,
    recordedPath: registered?.rel_path,
    diskAtRecordedPath: fs.existsSync(path.join(libraryRoot, pathBefore)),
    filesAfter: fs.readdirSync(path.join(libraryRoot, '旧名')),
  }));
  assert.ok(registered, '原图路径已登记');
  assert.match(error?.message, /ENOENT/);
  assert.equal(fs.existsSync(path.join(libraryRoot, pathBefore)), true, '库中原图路径须在磁盘逐字复原');
  assert.equal(fs.readFileSync(path.join(libraryRoot, pathBefore), 'utf8'), 'first-original');
  assert.equal(library.repo.getFolder(first).rel_path, '旧名');
  assert.equal(library.repo.getFolder(second).rel_path, 'other-old');
  assert.equal(identityRepo.currentName(first), '旧名');
  assert.equal(identityRepo.currentName(second), 'other-old');
  assert.deepEqual(fs.readdirSync(libraryRoot).sort(), ['occupied-target', '旧名'].sort());
  assert.equal(fs.readFileSync(path.join(libraryRoot, 'occupied-target', 'kept.jpg'), 'utf8'), 'occupied');
  assert.equal(fs.existsSync(path.join(libraryRoot, '新标准名')), false, '第一个画师也不得留下半成品目录');
});
