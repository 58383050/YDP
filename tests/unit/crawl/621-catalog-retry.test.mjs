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

test('621 legacy progress with account id does not skip sites or hot-loop task-drain', { timeout: 5000 }, async t => {
  let ticks = 0;
  const c = setupCrawl(t, {
    clock: () => {
      if (++ticks > 40) throw new Error('legacy_progress_hot_loop');
      return 1700000000000 + ticks;
    },
  });
  const roundId = c.rounds.ensureStartupRound().id;
  const { task } = c.scheduler.ensureTask({ roundId, artistId: 1, scope: 'full_history' });
  c.repository.updateTask(task.id, {
    progressJson: JSON.stringify({
      account: 5684,
      cursor: '433245252506089650',
      legacy: { fact: null, remaining: 0, task: 1455 },
      site: 'BILIBILI',
      uid: '185771046',
    }),
  });
  const seen = [];
  const engine = createTestEngine(c, {
    pixivCapacity: () => 1,
    siteCapacity: site => (site === 'P' ? 1 : 0),
    accountsOf: () => [
      { platform: 'P', accountUid: '36055573' },
      { platform: 'TWITTER', accountUid: 'fanteam929' },
    ],
    async fetchRecords(site) {
      seen.push(site);
      return [];
    },
  });
  await engine.runTasks();
  assert.deepEqual(seen, ['P']);
  const saved = JSON.parse(c.repository.getTask(task.id).progress_json);
  assert.equal(saved.facts?.['P:36055573']?.exhausted, true);
  assert.equal('legacy' in saved, false);
});
