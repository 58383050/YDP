import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { libraryFixture } from './_fixture.js';

test('594/626 presence finishes its original scope while downloads continue', async t => {
  const fsOps = { ...fs, promises: {
    ...fs.promises,
    stat(file) {
      if (file.endsWith('missing-50.jpg')) add(301);
      return fs.promises.stat(file);
    },
  } };
  const { services, identityRepo } = libraryFixture(t, { fsOps });
  const artistId = identityRepo.createArtist();
  const add = n => services.repo.upsertFile({
    artistId, relPath: `missing-${n}.jpg`, owned: 1, contentKey: String(n),
  });
  for (let n = 0; n < 301; n++) add(n);
  const { checked, updates } = await services.presence.verifyPresence();
  assert.equal(checked, 301);
  assert.deepEqual(updates.map(row => row.relPath), Array.from({ length: 301 }, (_, n) => `missing-${n}.jpg`));
  const files = services.repo.listFiles(artistId);
  assert.equal(files.length, 302);
  assert.ok(files.slice(0, 301).every(file => !file.present && file.owned));
  assert.equal(files.at(-1).present, 1);
});

test('1098 independent profile requests start before maintenance admission', async t => {
  const { identityRepo } = libraryFixture(t);
  const admission = Promise.withResolvers();
  const requested = [];
  const waiting = Promise.withResolvers();
  const request = site => {
    requested.push(site);
    return { status: 200, body: JSON.stringify([{ id: 42, name: 'artist' }]) };
  };
  const load = identityRepo.profiles(request, Infinity, null, {
    yieldBackground() {
      waiting.resolve();
      return admission.promise;
    },
  });
  try {
    await Promise.race([waiting.promise, load.then(() => assert.fail('refresh bypassed admission'))]);
    assert.deepEqual(requested.sort(), ['D', 'Y']);
  } finally {
    admission.resolve();
  }
  const index = await load;
  assert.deepEqual(index.byName('artist').map(row => row.site).sort(), ['D', 'Y']);
});
