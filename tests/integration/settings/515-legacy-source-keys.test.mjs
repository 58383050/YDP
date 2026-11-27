import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { applyNameOrder, renamePlatformAccount } from '../../../src/server/identity/names.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';

// 按存量形状直接落库：来源名键大小写由调用方给定。
function seed(db, repo, current, stored) {
  const artistId = repo.createArtist({ status: 'confirmed' });
  repo.setCurrentName(artistId, current, 'manual');
  const ids = Object.fromEntries(Object.entries(stored)
    .map(([key, name]) => [key, repo.ensureName(artistId, name, key)]));
  db.prepare('UPDATE artist SET source_names = ? WHERE id = ?').run(JSON.stringify(ids), artistId);
  return artistId;
}

function setup(t) {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  migrate(db);
  const repo = createIdentityRepository(db);
  const priority = createPriorityResolver(db, {
    onNameOrder: (previous, next) => applyNameOrder(repo, previous, next),
  });
  return { db, repo, priority };
}

test('515 stored upper and lower case source keys give the same standard name after reordering', (t) => {
  const { db, repo, priority } = setup(t);
  priority.registerNewSource('X');
  db.exec("UPDATE source_adapter SET state = 'active' WHERE source = 'X'");
  const legacy = seed(db, repo, 'Y-name', { y: 'Y-name', X: 'X-name' });
  const current = seed(db, repo, 'Y-name', { y: 'Y-name', x: 'X-name' });
  priority.reorderAll({
    image: ['X', 'P', 'Y', 'D'], name: ['X', 'Y', 'D', 'P'], tag: ['X', 'Y', 'D', 'P'],
  });
  assert.deepEqual([legacy, current].map((id) => repo.currentName(id)), ['X-name', 'X-name']);
});

test('515 renaming a D account keeps the higher-ranked name stored under an upper case key', (t) => {
  const { db, repo } = setup(t);
  const artistId = seed(db, repo, 'Y original', { Y: 'Y original', D: 'D original' });
  const account = repo.addAccount({ artistId, platform: 'D', accountUid: 'd1', displayName: 'D original' });
  renamePlatformAccount(repo, account, 'D renamed');
  assert.equal(repo.currentName(artistId), 'Y original');
  assert.equal(repo.currentSourceNames(artistId).d, 'D renamed');
});

test('515 coexisting cases read the lower case key and the next write leaves one key per source', (t) => {
  const { db, repo } = setup(t);
  const artistId = seed(db, repo, 'D current', { d: 'D current', D: 'D shadowed' });
  assert.equal(repo.currentSourceNames(artistId).d, 'D current');
  repo.setSourceName(artistId, 'D', 'D renamed');
  assert.equal(repo.currentSourceNames(artistId).d, 'D renamed');
  const stored = db.prepare('SELECT source_names FROM artist WHERE id = ?').get(artistId).source_names;
  assert.deepEqual(Object.keys(JSON.parse(stored)), ['d']);
});
