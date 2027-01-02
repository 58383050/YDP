import test from 'node:test';
import assert from 'node:assert/strict';
import { createTaskDrain } from '../../../src/server/crawl/task-drain.js';
import { setupCrawl } from './_crawl-fixture.js';

test('各排各队：慢站占满超过 64 个活跃画师任务时，空闲的 D 站点仍必须立即领取新任务', async (context) => {
  const { repository, rounds, scheduler, clock } = setupCrawl(context);
  const roundId = rounds.ensureStartupRound().id;
  // 先创建 66 个慢站（P/BILIBILI/TWITTER）画师任务，让它们全部挂在 active 里占满原 MAX_ACTIVE_TASKS=64
  const slowSites = ['P', 'BILIBILI', 'TWITTER'];
  for (let artistId = 1; artistId <= 66; artistId += 1) {
    repository.createTask({ roundId, artistId, tier: 1, scope: 'incremental', now: clock() });
  }
  // 再创建 5 个 D 站点画师任务（D 端口完全空闲）
  for (let artistId = 67; artistId <= 71; artistId += 1) {
    repository.createTask({ roundId, artistId, tier: 1, scope: 'incremental', now: clock() });
  }

  const held = [];
  const dStarted = [];
  let releaseAll = false;

  const drain = createTaskDrain({
    repository,
    scheduler,
    waitingForPort: new Set(),
    pixivCapacity: () => 8,
    siteCapacity: (site) => ({ BILIBILI: 8, TWITTER: 8, D: 6 }[site] ?? 1),
    publishing: { promoteSettledArtists() {} },
    isImportPending: () => false,
    accountsOf: (artistId) => {
      if (artistId <= 66) {
        const platform = slowSites[(artistId - 1) % slowSites.length];
        return [{ platform, accountUid: `slow-${artistId}` }];
      }
      return [{ platform: 'D', accountUid: `d-${artistId}` }];
    },
    async executeTask(task, _rescanId, accounts, siteDone) {
      const site = accounts[0].platform;
      if (site === 'D') {
        dStarted.push(task.artist_id);
        siteDone?.('D');
        scheduler.complete(task.id);
        return;
      }
      if (!releaseAll) {
        const waiter = Promise.withResolvers();
        held.push(waiter);
        await waiter.promise;
      }
      siteDone?.(site);
      scheduler.complete(task.id);
    },
  });

  const promise = drain();
  for (let i = 0; i < 120; i += 1) await new Promise((r) => setImmediate(r));

  const dStartedWhileSlowBlocked = [...dStarted];
  releaseAll = true;
  for (const w of held) w.resolve();
  await promise;

  assert.equal(
    dStartedWhileSlowBlocked.length,
    5,
    `慢站占住 66 个活跃画师任务时，空闲的 D 站必须照常启动全部 5 个任务，实际仅启动 ${dStartedWhileSlowBlocked.length}`,
  );
});
