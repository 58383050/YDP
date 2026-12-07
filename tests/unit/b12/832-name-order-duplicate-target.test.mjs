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

test('832 批内重名：两画师同指操作前不存在的目标，第二项被拒后第一项完整复原（重名用例）', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-832-atomic-'));
  const libraryRoot = path.join(dir, 'library');
  fs.mkdirSync(libraryRoot);
  fs.mkdirSync(path.join(libraryRoot, '旧名'));
  fs.writeFileSync(path.join(libraryRoot, '旧名', '144510338 p0 旧名.jpg'), 'first-original');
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
  library.repo.upsertFile({ artistId: first, relPath: '旧名/144510338 p0 旧名.jpg', present: 1, owned: 1 });
  library.repo.upsertFolder({ artistId: second, relPath: 'other-old' });
  library.repo.upsertFile({ artistId: second, relPath: 'other-old/144510339 p0 other-old.jpg', present: 1, owned: 1 });

  identityRepo.setSourceName(first, 'd', '旧名');
  identityRepo.setSourceName(first, 'p', '新标准名');
  identityRepo.setCurrentName(first, '旧名', 'd');
  identityRepo.setSourceName(first, 'k', '新标准名');
  identityRepo.setSourceName(second, 'd', 'other-old');
  identityRepo.setCurrentName(second, 'other-old', 'd');
  identityRepo.setSourceName(second, 'k', 'occupied-target');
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

  let error = null;
  try {
    await save.handler({ body: { image: seeded.image, name: ['K', 'Y', 'D', 'P'], tag: seeded.tag } });
  } catch (err) {
    error = err;
  }

  assert.equal(error?.message, 'target_folder_exists', '冲突目标必须在动盘前被识别');
  assert.equal(library.repo.getFolder(first).rel_path, '旧名');
  assert.equal(library.repo.getFolder(second).rel_path, 'other-old');
  assert.equal(identityRepo.currentName(first), '旧名');
  assert.equal(identityRepo.currentName(second), 'other-old');
  assert.deepEqual(fs.readdirSync(libraryRoot).sort(), ['occupied-target', 'other-old', '旧名'].sort());
  assert.equal(fs.readFileSync(path.join(libraryRoot, '旧名', '144510338 p0 旧名.jpg'), 'utf8'), 'first-original');
  assert.equal(fs.readFileSync(path.join(libraryRoot, 'other-old', '144510339 p0 other-old.jpg'), 'utf8'), 'second-original');
  assert.equal(fs.readFileSync(path.join(libraryRoot, 'occupied-target', 'kept.jpg'), 'utf8'), 'occupied');
  assert.equal(fs.existsSync(path.join(libraryRoot, '新标准名')), false, '第一个画师也不得留下半成品目录');
});

test('832 批内重名：第二项拒绝后第一项目录、入库记录与文件字节完整复原', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-832-duplicate-target-'));
  const libraryRoot = path.join(dir, 'library');
  fs.mkdirSync(libraryRoot);
  fs.mkdirSync(path.join(libraryRoot, 'Before'));
  fs.writeFileSync(path.join(libraryRoot, 'Before', '901 p0 Before.jpg'), 'first-original');
  fs.mkdirSync(path.join(libraryRoot, 'Other'));
  fs.writeFileSync(path.join(libraryRoot, 'Other', '902 p0 Other.jpg'), 'second-original');

  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  const identityRepo = createIdentityRepository(db);
  const library = createLibraryServices({ db, identityRepo, config: { libraryRoot }, schedule: () => {} });
  const first = identityRepo.createArtist({ status: 'confirmed' });
  const second = identityRepo.createArtist({ status: 'confirmed' });
  library.repo.upsertFolder({ artistId: first, relPath: 'Before' });
  library.repo.upsertFile({ artistId: first, relPath: 'Before/901 p0 Before.jpg', present: 1, owned: 1 });
  library.repo.upsertFolder({ artistId: second, relPath: 'Other' });
  library.repo.upsertFile({ artistId: second, relPath: 'Other/902 p0 Other.jpg', present: 1, owned: 1 });

  for (const [artistId, oldName] of [[first, 'Before'], [second, 'Other']]) {
    identityRepo.setSourceName(artistId, 'd', oldName);
    identityRepo.setSourceName(artistId, 'y', 'After');
    identityRepo.setCurrentName(artistId, oldName, 'd');
  }
  db.prepare("UPDATE source_priority SET position = 1 WHERE dimension = 'name' AND source = 'y'").run();
  db.prepare("UPDATE source_priority SET position = 3 WHERE dimension = 'name' AND source = 'k'").run();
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

  assert.equal(fs.existsSync(path.join(libraryRoot, 'After')), false, '目标在操作前不存在');
  let error = null;
  try {
    await save.handler({ body: { image: seeded.image, name: ['Y', 'K', 'D', 'P'], tag: seeded.tag } });
  } catch (err) {
    error = err;
  }
  assert.equal(error, null, '批内重名目标由本次操作产生，不是操作前预占');
  assert.equal(library.repo.getFolder(first).rel_path, 'Before');
  assert.equal(library.repo.getFolder(second).rel_path, 'Other');
  assert.equal(identityRepo.currentName(first), 'Before');
  assert.equal(identityRepo.currentName(second), 'Other');
  assert.deepEqual(fs.readdirSync(libraryRoot).sort(), ['Before', 'Other']);
  assert.equal(fs.readFileSync(path.join(libraryRoot, 'Before', '901 p0 Before.jpg'), 'utf8'), 'first-original');
  assert.equal(fs.readFileSync(path.join(libraryRoot, 'Other', '902 p0 Other.jpg'), 'utf8'), 'second-original');
  assert.equal(fs.existsSync(path.join(libraryRoot, 'After')), false, '第一项完整复原，不留半成品目录');
});

