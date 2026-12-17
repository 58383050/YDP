import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';

test('236 startup closes only pending requests and preserves checkpoints', context => {
  const db = openDatabase(':memory:');
  context.after(() => db.close());
  migrate(db);
  const repo = createCrawlRepository(db);
  const append = outcome => repo.appendPortObservation({ port: 7897, ts: 5, kind: 'request', outcome, detail: { windowCheckpoint: 2 } });
  const prior = append('pending');
  for (let index = 1; index < 2321; index++) append('pending');
  const done = append('ok');
  assert.equal(repo.interruptPendingRequests(), 2321);
  assert.equal(repo.interruptPendingRequests(), 0);
  assert.equal(repo.getPortObservation(prior).outcome, 'network_error');
  assert.equal(repo.getPortObservation(done).outcome, 'ok');
  assert.deepEqual(repo.listPortObservations({ outcome: 'network_error' })[0].detail,
    { windowCheckpoint: 2, error: 'interrupted_by_restart' });
});
