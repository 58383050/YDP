import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl } from './_crawl-fixture.js';

test('619 retrigger between failure and retry keeps the same task and cursor', context => {
  const { scheduler, rounds, repository } = setupCrawl(context);
  const spec = { roundId: rounds.ensureStartupRound().id, artistId: 9, scope: 'full_history' };
  const { task } = scheduler.ensureTask(spec);
  repository.updateTask(task.id, { progressJson: '{"record":76}' });
  scheduler.failRetryable(scheduler.claimNext(), 'connection', 'fetch');
  const again = scheduler.ensureTask(spec);
  assert.equal(again.created, false);
  assert.equal(again.task.id, task.id);
  assert.equal(again.task.progress_json, '{"record":76}');
});
