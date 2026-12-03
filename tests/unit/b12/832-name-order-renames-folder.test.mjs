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

test('832 改名称顺序经生产回调同步更名目录与 artist_folder.rel_path', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-832-route-'));
  const libraryRoot = path.join(dir, 'library');
  fs.mkdirSync(libraryRoot);
  fs.mkdirSync(path.join(libraryRoot, '旧名'));
  fs.writeFileSync(path.join(libraryRoot, '旧名', '144510338 p0 旧名.jpg'), 'original-bytes');
  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  const identityRepo = createIdentityRepository(db);
  const library = createLibraryServices({ db, identityRepo, config: { libraryRoot }, schedule: () => {} });
  const artistId = identityRepo.createArtist({ status: 'confirmed' });
  library.repo.upsertFolder({ artistId, relPath: '旧名' });
  library.repo.upsertFile({ artistId, relPath: '旧名/144510338 p0 旧名.jpg', present: 1, owned: 1 });
  identityRepo.setSourceName(artistId, 'd', '旧名');
  identityRepo.setSourceName(artistId, 'p', '新标准名');
  identityRepo.setCurrentName(artistId, '旧名', 'd');
  identityRepo.setSourceName(artistId, 'k', '新标准名');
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
  await save.handler({
    body: { image: seeded.image, name: ['K', 'Y', 'D', 'P'], tag: seeded.tag },
  });

  assert.equal(identityRepo.currentName(artistId), '新标准名');
  assert.equal(library.repo.getFolder(artistId).rel_path, '新标准名');
  assert.equal(fs.existsSync(path.join(libraryRoot, '旧名')), false);
  assert.deepEqual(fs.readdirSync(path.join(libraryRoot, '新标准名')), ['144510338 p0 新标准名.jpg']);
  assert.equal(fs.readFileSync(path.join(libraryRoot, '新标准名', '144510338 p0 新标准名.jpg'), 'utf8'), 'original-bytes');
});
