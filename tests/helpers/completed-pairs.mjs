import assert from 'node:assert/strict';
import { createSimilarityStores } from '../../src/server/similarity/repository.js';

export function assertSingleCompletedPair(db, artistId, workIds) {
  const { runner } = createSimilarityStores(db).ports;
  const facts = runner.listCompletedPairFacts(artistId);
  assert.equal(facts.length, 1);
  const [fact] = facts;
  assert.deepEqual([fact.workId, fact.peerWorkId].sort(), [...workIds].sort());
  assert.deepEqual([fact.pageKey, fact.peerPageKey], [null, null]);
  assert.equal(fact.pairState, 'completed');
  assert.equal(fact.pairResult, 'no_match');
}
