import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createLibraryRepository } from '../../../src/server/library/repository.js';
import { createStartupArtistRename } from '../../../src/server/wiring/artist-rename.js';
import { startApp } from '../settings/_app-process.mjs';
import { A, B, libraryFixture, makeFolder } from './_fixture.js';

const cases = [
  { folder: 'pixiv-artist', source: 'P', first: '101 p0 pixiv-artist.jpg', later: '102 p0 pixiv-artist.jpg' },
  { folder: 'yande-artist', source: 'Y', first: 'yande.re 101 yande-artist.jpg', later: 'yande.re 102 yande-artist.jpg' },
  { folder: 'danbooru-artist', source: 'D', first: 'D_101 danbooru-artist.jpg', later: 'D_102 danbooru-artist.jpg' },
];

function seed(root) {
  for (const { folder, first, later } of cases) {
    makeFolder(root, folder, { [first]: A, [later]: B });
  }
}

test('640 real server startup imports disk artists and images and selects new artists', async (t) => {
  const { db } = await startApp(t, { prepare: seed });
  const identity = createIdentityRepository(db);
  const library = createLibraryRepository(db);
  const deadline = Date.now() + 2000;
  while (library.countFiles() < cases.length * 2 && Date.now() < deadline) {
    await delay(20);
  }
  for (const { folder, first, later } of cases) {
    const artist = library.findFolderByRelPath(folder);
    assert.ok(artist, `startup must import ${folder}`);
    assert.equal(identity.currentName(artist.artist_id), folder);
    assert.ok(identity.listSelection().includes(artist.artist_id));
    assert.deepEqual(library.listFiles(artist.artist_id).map(({ rel_path }) => rel_path), [
      `${folder}/${first}`,
      `${folder}/${later}`,
    ]);
  }
});

test('640 PID, YID and DID lookups stop at the first verified folder match', async (t) => {
  const { libraryRoot, services, identityRepo } = libraryFixture(t);
  seed(libraryRoot);
  await services.rescan();
  const requests = [];
  const job = createStartupArtistRename({
    identityRepo,
    library: services,
    exists: async ({ name }) => ({ verdict: 'present', name }),
    resolveNames: async ({ source, workId }) => {
      requests.push([source, workId]);
      const { folder } = cases.find((item) => item.source === source);
      return source === 'P'
        ? { ok: true, uid: '42', observation: { verdict: 'present', name: folder } }
        : { ok: true, names: [{ source, name: folder }] };
    },
  });

  assert.deepEqual(await job.run(), { renamed: 0, skipped: [] });
  assert.deepEqual(requests.sort(), [['D', '101'], ['P', '101'], ['Y', '101']]);
});

test('640 an earlier nonmatch does not suppress a later verified folder match', async (t) => {
  const { libraryRoot, services, identityRepo } = libraryFixture(t);
  makeFolder(libraryRoot, 'correct-artist', {
    '101 p0 correct-artist.jpg': A,
    '102 p0 correct-artist.jpg': B,
    'D_103 correct-artist.jpg': A,
  });
  await services.rescan();
  const requests = [];
  const job = createStartupArtistRename({
    identityRepo,
    library: services,
    exists: async ({ name }) => ({ verdict: 'present', name }),
    resolveNames: async ({ workId }) => {
      requests.push(workId);
      return {
        ok: true,
        uid: workId,
        observation: { verdict: 'present', name: workId === '101' ? 'other-artist' : 'correct-artist' },
      };
    },
  });

  assert.deepEqual(await job.run(), { renamed: 0, skipped: [] });
  assert.deepEqual(requests, ['101', '102']);
});
