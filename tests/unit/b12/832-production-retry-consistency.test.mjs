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

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test('832 生产调度下批内改名失败回滚后不得由后台重试破坏库盘一致', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-832-prod-retry-'));
  const libraryRoot = path.join(dir, 'library');
  fs.mkdirSync(libraryRoot);
  fs.mkdirSync(path.join(libraryRoot, '旧名'));
  fs.writeFileSync(path.join(libraryRoot, '旧名', '144510338 p0 旧名.jpg'), 'first-original');
  fs.mkdirSync(path.join(libraryRoot, 'other-old'));
  fs.writeFileSync(path.join(libraryRoot, 'other-old', '144510340 p0 other-old.jpg'), 'second-original');

  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  const identityRepo = createIdentityRepository(db);
  const library = createLibraryServices({ db, identityRepo, config: { libraryRoot } });
  const first = identityRepo.createArtist({ status: 'confirmed' });
  const second = identityRepo.createArtist({ status: 'confirmed' });
  library.repo.upsertFolder({ artistId: first, relPath: '旧名' });
  library.repo.upsertFile({ artistId: first, relPath: '旧名/144510338 p0 旧名.jpg', present: 1, owned: 1 });
  library.repo.upsertFolder({ artistId: second, relPath: 'other-old' });
  library.repo.upsertFile({ artistId: second, relPath: 'other-old/144510340 p0 other-old.jpg', present: 1, owned: 1 });

  identityRepo.setSourceName(first, 'd', '旧名');
  identityRepo.setCurrentName(first, '旧名', 'd');
  identityRepo.setSourceName(first, 'p', '新标准名');
  identityRepo.setSourceName(first, 'k', '新标准名');
  identityRepo.setSourceName(second, 'd', 'other-old');
  identityRepo.setCurrentName(second, 'other-old', 'd');
  identityRepo.setSourceName(second, 'k', 'free-target');
  db.prepare("UPDATE source_adapter SET state = 'active' WHERE source = 'K'").run();
  for (const dimension of ['image', 'name', 'tag']) {
    db.prepare('INSERT INTO source_priority (dimension, source, position) VALUES (?, ?, ?)').run(dimension, 'K', 3);
  }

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
    await save.handler({
      body: {
        image: ['P', 'Y', 'D', 'K'],
        name: ['K', 'Y', 'D', 'P'],
        tag: ['Y', 'D', 'P', 'K'],
      },
    });
  } catch (err) {
    error = err;
  }
  assert.match(error?.message, /ENOENT/, '第二个画师旧目录缺失须让批事务失败');
  fs.mkdirSync(path.join(libraryRoot, 'other-old'));
  fs.writeFileSync(path.join(libraryRoot, 'other-old', '144510340 p0 other-old.jpg'), 'second-original');
  await delay(150);

  const state = {
    firstName: identityRepo.currentName(first),
    firstFolder: library.repo.getFolder(first).rel_path,
    secondName: identityRepo.currentName(second),
    secondFolder: library.repo.getFolder(second).rel_path,
    dirs: fs.readdirSync(libraryRoot).sort(),
    oldExists: fs.existsSync(path.join(libraryRoot, 'other-old')),
    newExists: fs.existsSync(path.join(libraryRoot, 'free-target')),
    pending: library.renamer.pending(),
  };
  assert.deepEqual(state, {
    firstName: '旧名',
    firstFolder: '旧名',
    secondName: 'other-old',
    secondFolder: 'other-old',
    dirs: ['other-old', '旧名'],
    oldExists: true,
    newExists: false,
    pending: null,
  });
  assert.equal(fs.readFileSync(path.join(libraryRoot, 'other-old', '144510340 p0 other-old.jpg'), 'utf8'), 'second-original');
});
