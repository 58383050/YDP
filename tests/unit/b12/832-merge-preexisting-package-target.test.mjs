import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { libraryFixture, makeFolder, A, B } from '../../integration/library/_fixture.js';

test('832 合并路径：包根预存空目标目录在回滚后仍存在', async (t) => {
  const { dir, libraryRoot, services } = libraryFixture(t);
  const packageRoot = path.join(dir, 'packages');
  makeFolder(libraryRoot, 'FirstOld', { '101 old.jpg': A });
  makeFolder(libraryRoot, 'SecondOld', { '102 old.jpg': B });
  makeFolder(packageRoot, 'FirstOld', { '101 old.mpkg': A });
  makeFolder(packageRoot, 'Target', {});
  services.pathConfig.setPackageRoot(packageRoot);
  await services.scanner.scan();
  const realTransaction = services.repo.transaction;
  services.repo.transaction = (fn) => realTransaction(() => {
    fn();
    throw new Error('injected_transaction_failure');
  });
  t.after(() => { services.repo.transaction = realTransaction; });

  const result = services.renamer.mergeArtistFolders({
    artistId: services.repo.findFolderByRelPath('FirstOld').artist_id,
    sourceFolders: ['FirstOld', 'SecondOld'],
    standardName: 'Target',
    oldNames: ['FirstOld', 'SecondOld'],
  });

  assert.equal(result.ok, false);
  assert.equal(fs.existsSync(path.join(packageRoot, 'Target')), true);
  assert.deepEqual(fs.readdirSync(path.join(packageRoot, 'Target')), []);
  assert.equal(fs.existsSync(path.join(libraryRoot, 'FirstOld', '101 old.jpg')), true);
  assert.equal(fs.existsSync(path.join(libraryRoot, 'SecondOld', '102 old.jpg')), true);
});
