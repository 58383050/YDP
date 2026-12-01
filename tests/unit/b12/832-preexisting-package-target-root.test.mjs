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
  return { image: ['P', 'Y', 'D', 'K'], tag: ['Y', 'D', 'P', 'K'] };
}

function tree(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? [`${entry.name}/`, ...tree(full).map((child) => `${entry.name}\\${child}`)] : [entry.name];
  }).sort();
}

test('832 预存空包根目标目录：整批回滚后仍保留该目录', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-832-preexisting-'));
  const libraryRoot = path.join(dir, 'library');
  const packageRoot = path.join(dir, 'packages');
  fs.mkdirSync(path.join(libraryRoot, 'Before'), { recursive: true });
  fs.mkdirSync(path.join(packageRoot, 'After'), { recursive: true });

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
  library.repo.upsertFolder({ artistId: first, relPath: 'Before' });
  library.repo.upsertFolder({ artistId: second, relPath: 'MissingSource' });
  identityRepo.setSourceName(first, 'd', 'Before');
  identityRepo.setSourceName(first, 'k', 'After');
  identityRepo.setCurrentName(first, 'Before', 'd');
  identityRepo.setSourceName(second, 'd', 'MissingSource');
  identityRepo.setSourceName(second, 'k', 'SecondTarget');
  identityRepo.setCurrentName(second, 'MissingSource', 'd');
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

  let error = null;
  try {
    await save.handler({ body: { image: seeded.image, name: ['K', 'Y', 'D', 'P'], tag: seeded.tag } });
  } catch (err) {
    error = err;
  }

  assert.match(error?.message, /ENOENT/);
  assert.deepEqual(tree(packageRoot), ['After/'], '预存空包根目标目录不是本次调用创建的，回滚不得删除');
});
