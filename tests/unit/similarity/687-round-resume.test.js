import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createSimilarityRunner } from '../../../src/server/similarity/runner.js';

test('687 恢复：resume 补齐 running 轮', () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createSimilarityStores(db, { clock: () => 1000 });
  const runner = createSimilarityRunner({ repository: repository.ports.runner });
  const round = repository.rounds.startRound({ artistId: 7, cards: [{ workId: 1, pageKey: null, qualifiedNew: 1 }] });
  assert.equal(typeof runner.resume, 'function');
  assert.doesNotThrow(() => runner.resume());
  assert.equal(repository.view.getLatestRound(7).status, 'running');
});
