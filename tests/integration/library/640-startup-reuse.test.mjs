import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { A, libraryFixture, makeFolder } from './_fixture.js';

test('640 indexed originals skip startup reads but explicit refresh verifies bytes', async context => {
  let reads = 0;
  const fsOps = { ...fs, promises: { ...fs.promises, readFile(...args) {
    reads++;
    return fs.promises.readFile(...args);
  } } };
  const { libraryRoot, services } = libraryFixture(context, { fsOps });
  makeFolder(libraryRoot, 'artist', { '101 p0 artist.jpg': A });
  await services.rescan();
  const artistId = services.repo.findFolderByRelPath('artist').artist_id;
  const relPath = 'artist/101 p0 artist.jpg';
  const original = services.repo.getFile(artistId, relPath).contentKey;
  services.repo.upsertFile({ artistId, relPath, owned: 1, present: 1, contentKey: original });
  assert.equal(services.repo.getFile(artistId, relPath).stamp, null);
  reads = 0;
  await services.verifyAtStartup();
  assert.ok(services.repo.getFile(artistId, relPath).stamp);
  await services.verifyAtStartup(async () => {});
  assert.equal(reads, 0);
  await services.rescan();
  assert.equal(reads, 1);
  fs.appendFileSync(path.join(libraryRoot, relPath), 'changed');
  await services.verifyAtStartup();
  assert.equal(reads, 2);
  assert.notEqual(services.repo.getFile(artistId, relPath).contentKey, original);
  await services.verifyAtStartup();
  assert.equal(reads, 2);
});
