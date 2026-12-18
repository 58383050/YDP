import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl } from '../../unit/crawl/_crawl-fixture.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createProfileCache } from '../../../src/server/identity/profile-cache.js';
import { createDiscoveryRequests } from '../../../src/server/identity/discovery-requests.js';

for (const site of ['G', 'R34']) {
  test(`25 ${site} selected tags resume without skipping earlier names or repeating misses`, async context => {
    const { db } = setupCrawl(context);
    db.exec(`INSERT INTO artist_name(artist_id,name) VALUES (1,'one'),(2,'two'),(3,'three'),(3,'alias');
      INSERT INTO artist_selection VALUES (3)`);
    const seen = [];
    const request = Object.assign((source, name) => {
      seen.push(name);
      return { status: 200, body: '[]' };
    }, { sites: [site] });
    await createProfileCache(db)(request, 1);
    db.exec('DELETE FROM artist_selection; INSERT INTO artist_selection VALUES (2)');
    await createProfileCache(db)(request, Infinity);
    assert.deepEqual(seen, ['three', 'two', 'one', 'alias']);
    db.exec('UPDATE artist_profile_sync SET refreshed=0');
    await createProfileCache(db)(request, Infinity);
    assert.deepEqual(seen.slice(4), ['two', 'one', 'three', 'alias']);
  });
}

test('25 failed selected name reports its own id and keeps the earlier cursor recoverable', async context => {
  const { db } = setupCrawl(context);
  db.exec(`INSERT INTO artist_name(artist_id,name) VALUES (1,'old'),(2,'first'),(3,'second');
    INSERT INTO artist_selection VALUES (2),(3)`);
  const seen = [];
  const request = Object.assign((site, name) => {
    seen.push(name);
    return seen.length === 2 ? { status: 403 } : { status: 200, body: '[]' };
  }, { sites: ['G'] });
  await createProfileCache(db)(request, Infinity);
  assert.equal(db.prepare('SELECT cursor FROM artist_profile_error').get().cursor, '3');
  await createProfileCache(db)(request, Infinity);
  assert.deepEqual(seen, ['first', 'second', 'second', 'old']);
  assert.equal(db.prepare('SELECT count(*) AS total FROM artist_profile_error').get().total, 0);
});

test('25 pending bindings and queued site requests follow current selection', async context => {
  const identityRepo = createIdentityRepository(setupCrawl(context).db);
  for (const artistId of [1, 2, 3]) identityRepo.addCandidate({ artistId, platform: 'Y', accountUid: String(artistId) });
  const seen = [];
  const visit = createDiscoveryRequests({ identityRepo, lookup: work => {
    seen.push(work.id);
    if (work.id === 1) identityRepo.setSelection(3, true);
    return {};
  } });
  await Promise.all([1, 2, 3].map(id => visit(3, () => true, id).read({ id, source: 'Y' })));
  assert.deepEqual(seen, [1, 3, 2]);
  assert.deepEqual([...identityRepo.pendingArtistIds()], [3, 1, 2]);
});
