import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { libraryFixture, makeFolder, listTree, A } from '../../integration/library/_fixture.js';

test('832 一层源目录含未登记深层内容时改名成功且未登记内容整体搬入新根、旧根消失', async (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, 'Before', {
    '901 p0 Before.jpg': A,
  });
  fs.mkdirSync(path.join(libraryRoot, 'Before', 'one', 'two'), { recursive: true });
  fs.writeFileSync(path.join(libraryRoot, 'Before', 'one', '902 p0 Before.jpg'), A);
  fs.writeFileSync(path.join(libraryRoot, 'Before', 'one', 'two', 'sentinel'), 'unmanaged');
  await services.scanner.scan();
  const artistId = services.repo.findFolderByRelPath('Before').artist_id;

  const result = services.renamer.renameArtistFolderOnce({
    artistId,
    standardName: 'After',
    oldNames: ['Before'],
  });

  assert.equal(result.ok, true);
  assert.equal(services.repo.getFolder(artistId).rel_path, 'After');
  assert.equal(fs.readFileSync(path.join(libraryRoot, 'After', '901 p0 After.jpg')).equals(A), true);
  assert.equal(fs.readFileSync(path.join(libraryRoot, 'After', 'one', '902 p0 After.jpg')).equals(A), true);
  assert.deepEqual(fs.readdirSync(path.join(libraryRoot, 'After', 'one', 'two')), ['sentinel']);
  assert.equal(fs.readFileSync(path.join(libraryRoot, 'After', 'one', 'two', 'sentinel'), 'utf8'), 'unmanaged');
  assert.equal(fs.existsSync(path.join(libraryRoot, 'Before')), false);
});

test('832 顶层源目录含孤立 rot 时改名成功且孤立记录原样搬入新根、旧根消失', async (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, 'Before', {
    '901 p0 Before.jpg': A,
    '902 p0 Before.jpg.rot': '180',
  });
  await services.scanner.scan();
  const artistId = services.repo.findFolderByRelPath('Before').artist_id;
  const before = listTree(libraryRoot);

  const result = services.renamer.renameArtistFolderOnce({
    artistId,
    standardName: 'After',
    oldNames: ['Before'],
  });

  assert.equal(result.ok, true);
  assert.equal(services.repo.getFolder(artistId).rel_path, 'After');
  assert.equal(fs.readFileSync(path.join(libraryRoot, 'After', '901 p0 After.jpg')).equals(A), true);
  assert.equal(fs.readFileSync(path.join(libraryRoot, 'After', '902 p0 Before.jpg.rot'), 'utf8'), '180');
  assert.equal(fs.existsSync(path.join(libraryRoot, 'Before')), false);
  assert.equal(before.some((entry) => entry.rel.includes('rot')), true);
});
