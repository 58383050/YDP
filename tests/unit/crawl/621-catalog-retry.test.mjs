import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine } from './_crawl-fixture.js';
import { setImmediate as turn } from 'node:timers/promises';

test('621 retry only unfinished account after parallel fetch failure', async t => {
  const c = setupCrawl(t);
  const roundId = c.rounds.ensureStartupRound().id;
  const { task } = c.scheduler.ensureTask({ roundId, artistId: 1, scope: 'incremental' });
  const seen = [];
  const engine = createTestEngine(c, {
    accountsOf: () => ['P','Y'].map(platform => ({ platform, accountUid: '1' })),
    async fetchRecords(site) {
      seen.push(site);
      if (site === 'P' && seen.filter(s => s === site).length === 1) {
        await turn();
        concurrent = seen.includes('Y');
        throw new Error('offline');
      }
      return [];
    },
  });
  let concurrent = false;
  await engine.runTasks();
  assert.equal(concurrent, true);
  assert.deepEqual(seen.sort(), ['P','P','Y']);
  assert.equal(c.repository.getTask(task.id).status, 'done');
});
