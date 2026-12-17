import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl } from '../../unit/crawl/_crawl-fixture.js';

test('631 rescan claims use live selection, then submission order', context => {
  const { db, repository, queue } = setupCrawl(context);
  for (const artist of [4, 3, 2, 1]) queue.submit(artist);
  db.exec('INSERT INTO artist_selection VALUES (1),(2)');
  const claim = () => repository.claimNextRescan().artist_id;
  assert.equal(claim(), 2);
  db.exec('DELETE FROM artist_selection; INSERT INTO artist_selection VALUES (3)');
  assert.deepEqual([claim(), claim(), claim()], [3, 4, 1]);
});
