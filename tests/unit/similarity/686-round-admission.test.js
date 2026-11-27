import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';

test('686 执行段：后台轮以 running 进入（前台让位由 @B06 封面链供应后补证）', () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createSimilarityStores(db, { clock: () => 1000 });
  const round = repository.rounds.startRound({ artistId: 7, cards: [{ workId: 1, pageKey: null, qualifiedNew: 1 }] });
  assert.equal(repository.view.getLatestRound(7).status, 'running');
  assert.equal(round.roundId, repository.view.getLatestRound(7).roundId);
});
