import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';

test('685 historical facts stream in key order without locking writes and cluster reads only return matches', context => {
  const db = new DatabaseSync(':memory:');
  context.after(() => db.close());
  migrate(db);
  const { pairs: store } = createSimilarityStores(db);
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

test('685 failed pairs recover once and reversed writes preserve the completed match', context => {
  const db = new DatabaseSync(':memory:');
  context.after(() => db.close());
  migrate(db);
  const { pairs: store } = createSimilarityStores(db);
  const pair = { workId: 11, peerWorkId: 12, artistId: 3, pairOrigin: 'new' };
  store.recordPairFailure({ ...pair, reason: 'cover_unavailable' });
  assert.equal(store.getCompletedPairFact(pair), null);
  store.savePairFact({ ...pair, pairState: 'completed', pairResult: 'match' });
  const reverse = { ...pair, workId: 12, peerWorkId: 11 };
  store.recordPairFailure({ ...reverse, reason: 'cover_unavailable' });
  store.savePairFact({ ...reverse, pairState: 'completed', pairResult: 'no_match' });
  assert.equal(store.getCompletedPairFact(reverse).pairResult, 'match');
  assert.deepEqual(store.getCompletedPairFact(pair), store.getCompletedPairFact(reverse));
  assert.deepEqual(store.listCompletedPairFacts(3).map(f => [f.workId, f.peerWorkId, f.pairResult, f.reason]),
    [[11, 12, 'match', null]]);
});
