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
  return fs.readdirSync(dir).sort();
}

test('832 中间项仅显示名变化、本地目录名相同时不进入回滚集合', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-832-same-local-'));
  const libraryRoot = path.join(dir, 'library');
  fs.mkdirSync(libraryRoot);
  const galleryHex = 'ffd800bc0178ffd9';
  fs.mkdirSync(path.join(libraryRoot, 'FirstOld'));
  fs.mkdirSync(path.join(libraryRoot, 'Middle_Local'));
  fs.mkdirSync(path.join(libraryRoot, ' LateOld'));
  fs.writeFileSync(path.join(libraryRoot, 'FirstOld', '912341 p0.jpg'), Buffer.from(galleryHex, 'hex'));

  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  const identityRepo = createIdentityRepository(db);
  const library = createLibraryServices({ db, identityRepo, config: { libraryRoot }, schedule: () => {} });
  const first = identityRepo.createArtist({ status: 'confirmed' });
  const middle = identityRepo.createArtist({ status: 'confirmed' });
  const last = identityRepo.createArtist({ status: 'confirmed' });
  library.repo.upsertFolder({ artistId: first, relPath: 'FirstOld' });
  library.repo.upsertFile({ artistId: first, relPath: 'FirstOld/912341 p0.jpg', present: 1, owned: 1 });
  library.repo.upsertFolder({ artistId: middle, relPath: 'Middle_Local' });
  library.repo.upsertFolder({ artistId: last, relPath: ' LateOld' });
  identityRepo.setSourceName(first, 'd', 'FirstOld');
  identityRepo.setSourceName(first, 'k', 'FirstNew');
  identityRepo.setCurrentName(first, 'FirstOld', 'd');
  identityRepo.setSourceName(middle, 'd', 'Middle:Local');
  identityRepo.setSourceName(middle, 'k', 'Middle?Local');
  identityRepo.setCurrentName(middle, 'Middle:Local', 'd');
  identityRepo.setSourceName(last, 'd', ' LateOld');
  identityRepo.setSourceName(last, 'k', 'LateNew');
  identityRepo.setCurrentName(last, ' LateOld', 'd');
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

  fs.rmSync(path.join(libraryRoot, ' LateOld'), { recursive: true });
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
  };
  console.log(JSON.stringify(probe));
  assert.match(probe.error, /ENOENT/);
  assert.doesNotMatch(probe.error ?? '', /not iterable/);
  assert.deepEqual(probe.folders, [
    { artist_id: first, rel_path: 'FirstOld' },
    { artist_id: middle, rel_path: 'Middle_Local' },
    { artist_id: last, rel_path: ' LateOld' },
  ]);
  assert.deepEqual(probe.libraryEntries, ['FirstOld', 'Middle_Local']);
  assert.equal(fs.readFileSync(path.join(libraryRoot, 'FirstOld', '912341 p0.jpg')).toString('hex'), galleryHex);
  assert.equal(fs.existsSync(path.join(libraryRoot, 'FirstNew')), false);
});
