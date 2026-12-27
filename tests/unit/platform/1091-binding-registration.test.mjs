import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { writeBinding } from '../../../src/server/identity/binding.js';
import { listArtistPanel } from '../../../src/server/artist-panel/query.js';

test('1091 重复绑定保留用户调序，未启用的类 Yande 仅保留已有账号展示', context => {
  const db = openDatabase(':memory:');
  context.after(() => db.close());
  migrate(db);
  const repo = createIdentityRepository(db);
  const artistId = repo.createArtist();
  const priority = createPriorityResolver(db);
  priority.registerNewSource('K');
  priority.registerNewSource('TWITTER');
  const saved = ['Y', 'TWITTER', 'P', 'D', 'K'];
  priority.reorder('image', saved);
  for (const platform of ['TWITTER', 'K']) {
    writeBinding(repo, { artistId, platform, accountUid: 'art', displayName: 'art' });
  }
  assert.deepEqual(priority.orderFor('image'), saved);
  const panel = listArtistPanel(repo, { otherSourceKeys: priority.availableSources });
  assert.ok(panel.artists[0].accounts.some(account => account.platform === 'K'));
  assert.ok(!panel.bindingSources.includes('K'));
});
