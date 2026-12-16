import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createPairStore } from '../../../src/server/similarity/pair-store.js';

test('685 historical facts stream in key order without locking writes and cluster reads only return matches', context => {
  const db = new DatabaseSync(':memory:');
  context.after(() => db.close());
  migrate(db);
  const store = createPairStore(db);
  for (let peerWorkId = 2; peerWorkId <= 10; peerWorkId++) {
    store.savePairFact({ workId: 1, peerWorkId, roundId: 4, artistId: 9, pairState: 'completed',
      pairOrigin: 'new', pairResult: peerWorkId === 6 ? 'match' : 'no_match' });
  }
  const facts = store.listCompletedPairFacts(9, { batchSize: 3 });
  assert.equal(facts.next().value.peerWorkId, 2);
  assert.equal(db.isTransaction, false);
  const keys = rows => rows.map(row => [row.workId, row.peerWorkId]);
  assert.deepEqual(keys([...facts]), keys(store.listCompletedPairFacts(9).slice(1)));
  assert.deepEqual(store.listCompletedPairFacts(9, { matchesOnly: true }).map(row => row.peerWorkId), [6]);
  assert.deepEqual(store.listPairFacts(4, { matchesOnly: true }).map(row => row.peerWorkId), [6]);
});
