import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { libraryFixture, makeFolder, A, B } from './_fixture.js';
import { createStartupArtistRename } from '../../../src/server/wiring/artist-rename.js';
import { writeBinding } from '../../../src/server/identity/binding.js';

test('566 first-party image and matching package move together only for the bound author', async context => {
  const { dir, libraryRoot, services, identityRepo } = libraryFixture(context);
  const packageRoot = path.join(dir, 'packs');
  makeFolder(libraryRoot, 'Old', { 'TWITTER_123!2 Old.png': A });
  makeFolder(packageRoot, 'Old', { 'TWITTER_123!2 Old.mpkg': B });
  services.pathConfig.setPackageRoot(packageRoot);
  await services.scanner.scan();
  const artistId = services.repo.findFolderByRelPath('Old').artist_id;
  writeBinding(identityRepo, {artistId, platform:'TWITTER', accountUid:'art', displayName:'Old'});
  const run = uid => createStartupArtistRename({identityRepo, library:services,
    exists: () => assert.fail('must not call a booru endpoint'),
    resolveNames: async ({source,workId}) => {
      assert.equal(workId,'123!2');
      return {ok:true, uid, names:[{source,name:'New:Name'}]};
    },
  }).run();
  assert.equal((await run('other')).renamed,0);
  assert.equal((await run('art')).renamed,1);
  assert.deepEqual(fs.readFileSync(path.join(libraryRoot,'New_Name','TWITTER_123!2 New_Name.png')),A);
  assert.deepEqual(fs.readFileSync(path.join(packageRoot,'New_Name','TWITTER_123!2 New_Name.mpkg')),B);
  assert.deepEqual(services.repo.artistIdsForWork({source:'TWITTER',id:'123!2'}),new Set([artistId]));
});
