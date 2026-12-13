import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { listArtistPanel } from '../../../src/server/artist-panel/query.js';

test('562 historical panel name uses YWiki > Y > D > P without creating a current name', t => {
  const { identityRepo: repo } = createWaterfallEnv(t);
  const artistId = repo.createArtist({ status: 'confirmed' });
  const read = () => listArtistPanel(repo).artists.find(row => row.artistId === artistId).name;
  assert.equal(read(), null);
  for (const [platform, displayName] of [['P', 'pixiv'], ['D', 'dan'], ['Y', 'sarena']]) {
    repo.addAccount({ artistId, platform, accountUid: '41950', displayName });
    assert.equal(read(), displayName);
  }
  repo.setSourceName(artistId, 'ywiki', 'Wiki name');
  assert.equal(read(), 'Wiki name');
  assert.equal(repo.currentName(artistId), null);
  repo.setCurrentName(artistId, 'Chosen', 'manual');
  assert.equal(read(), 'Chosen');
});
