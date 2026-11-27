import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createSimilarityRunner } from '../../../src/server/similarity/runner.js';

test('684 完成事实：整轮页对终态后 completedSeq 推进', () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createSimilarityStores(db, { clock: () => 1000 });
  const round = repository.rounds.startRound({ artistId: 7, cards: [{ workId: 1, pageKey: null, qualifiedNew: 1 }] });
  repository.commit.completeRound({ roundId: round.roundId, build: () => [], decide: () => false });
  const latest = repository.view.getLatestRound(7);
  assert.equal(latest.status, 'completed');
  assert.ok(latest.completedSeq > 0);
});
