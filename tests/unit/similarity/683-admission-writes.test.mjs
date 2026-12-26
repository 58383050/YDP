import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createPairExecutor } from '../../../src/server/similarity/executor.js';
import { createSimilarityAdmission } from '../../../src/server/similarity/admission.js';

test('683 admission commits bounded groups before publishing, including partial progress', async context => {
  const db = new DatabaseSync(':memory:');
  context.after(() => db.close());
  migrate(db);
  const stores = createSimilarityStores(db);
  const writes = context.mock.method(db, 'exec');
  let checked = 0;
  const executor = createPairExecutor({ repository: stores.ports.executor,
    factsOf() {
      assert.equal(db.isTransaction, false);
      return [{}, { coverState: ++checked === 40 ? 'pending' : 'ready' }];
    }, metricsOfPair: () => 1, comparePair: () => 'match' });
  const counts = [];
  executor.subscribePairCompleted(() => counts.push(stores.pairs.listCompletedPairFacts(7).length));
  const admission = createSimilarityAdmission({ executor, artistOf: () => 7,
    admittedPagesOf: () => Array.from({ length: 41 }, (_, index) => ({ workId: index + 1 })) });
  assert.deepEqual(await admission.similarity({ workId: 1 }), { ok: false, pendingWorks: [41] });
  assert.equal(counts.length, 39);
  assert.equal(counts[0], 32);
  assert.equal(counts.at(-1), 39);
  assert.equal(writes.mock.calls.filter(call => call.arguments[0] === 'COMMIT').length, 2);
  assert.deepEqual(await admission.similarity({ workId: 1 }), { ok: true });
  assert.equal(checked, 41);
  assert.equal(counts.length, 40);
});
