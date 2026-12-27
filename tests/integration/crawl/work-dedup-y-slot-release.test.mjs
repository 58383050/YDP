// 先红后绿（配套调度优化：Y 站目录拉取完成后提前释放 Y 并发槽位，保留 Y→D supplement 补查）：
// 1. record-fetcher.fetchAccountRecords('Y') 在 Y 拉完目录后立即触发 onCatalogFetched，
//    不等 D 站 supplement 完成，且最终仍保留 linkedPosts；
// 2. task-drain（增量）与 rescan-runner（重扫）在 Y 槽位满载、首画师卡在 D 站 supplement 时，
//    后续画师的 Y 站目录拉取立即启动不被 D 站阻塞。
import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as tick } from 'node:timers/promises';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createEngine } from '../../../src/server/crawl/engine.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createRounds } from '../../../src/server/crawl/rounds.js';
import { createScheduler } from '../../../src/server/crawl/scheduler.js';
import { createGates } from '../../../src/server/crawl/gates.js';
import { createVisitAdmission } from '../../../src/server/platform/works/metadata.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';

test('dedup-step4 record-fetcher 在 Y 拉完目录后先触发 onCatalogFetched，再继续 D supplement', async () => {
  const events = [];
  const dGate = Promise.withResolvers();
  const fetcher = createRecordFetcher({
    clients: (source) => {
      if (source === 'Y') {
        return {
          async fetchPosts() {
            events.push('Y_fetched');
            return {
              ok: true,
              works: [{
                sourcePid: '9001',
                contentKey: 'md5_y',
                originUrl: 'https://i.pximg.net/img-original/img/2026/01/01/777_p0.jpg',
                width: 1000,
                height: 1000,
              }],
            };
          },
        };
      }
      if (source === 'D') {
        return {
          async fetchPosts() {
            events.push('D_started');
            await dGate.promise;
            events.push('D_finished');
            return {
              ok: true,
              works: [{
                sourcePid: 'd501',
                contentKey: 'md5_y',
                originUrl: 'https://i.pximg.net/img-original/img/2026/01/01/777_p0.jpg',
                width: 1000,
                height: 1000,
              }],
            };
          },
        };
      }
      return null;
    },
  });

  const promise = fetcher.fetchAccountRecords('Y', 'artist_y', undefined, {
    onCatalogFetched: () => events.push('Y_slot_released'),
  });
  await tick();
  await tick();
  assert.deepEqual(events.slice(0, 2), ['Y_fetched', 'Y_slot_released'], 'onCatalogFetched must fire right after Y catalog before D finishes');
  assert.ok(events.includes('D_started'), 'D supplement must still run');
  dGate.resolve();
  const records = await promise;
  assert.equal(records.length, 1);
  assert.equal(records[0].linkedPosts?.length, 1, 'Y→D supplement linkedPosts must be preserved');
  assert.equal(records[0].linkedPosts[0].sourcePid, 'd501');
});

test('dedup-step4 Y 拉完目录即释放 Y 槽位：Tier 1 卡在 D supplement 时 Tier 2 与重扫任务不被阻塞', async (t) => {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());

  const identity = createIdentityRepository(db);
  const repository = createCrawlRepository(db);
  const rounds = createRounds({ repository, clock: () => 1000 });
  // Artist 1 is selected (Tier 1); Artist 2 is unselected (Tier 2).
  const artist1 = identity.createArtist({ status: 'confirmed' });
  const artist2 = identity.createArtist({ status: 'confirmed' });
  identity.addAccount({ artistId: artist1, platform: 'Y', accountUid: 'tag_y_1' });
  identity.addAccount({ artistId: artist2, platform: 'Y', accountUid: 'tag_y_2' });
  const scheduler = createScheduler({ repository, isSelected: (id) => id === artist1, clock: () => 1000 });
  const gates = createGates({ repository, clock: () => 1000 });
  const admission = createVisitAdmission(db, { now: () => 1000 });

  const round = repository.createRound({ batchId: 'batch-y-early', kind: 'incremental', startedAt: 1000 });
  scheduler.ensureTask({ roundId: round.id, artistId: artist1, scope: 'incremental' });
  scheduler.ensureTask({ roundId: round.id, artistId: artist2, scope: 'incremental' });

  const dGate = Promise.withResolvers();
  const yFetched = [];
  const dStarted = [];
  const fetcher = createRecordFetcher({
    clients: (source) => {
      if (source === 'Y') {
        return {
          async fetchPosts({ tags }) {
            yFetched.push(tags);
            const idx = Number(tags.split('_').pop());
            return {
              ok: true,
              works: [{
                sourcePid: String(1000 + idx),
                contentKey: `md5_${idx}`,
                originUrl: `https://i.pximg.net/img-original/img/2026/01/01/${5000 + idx}_p0.jpg`,
                width: 800,
                height: 800,
              }],
            };
          },
        };
      }
      if (source === 'D') {
        return {
          async fetchPosts({ tags }) {
            dStarted.push(tags);
            await dGate.promise;
            const pid = tags.replace('pixiv:', '');
            return {
              ok: true,
              works: [{
                sourcePid: `d_${pid}`,
                contentKey: `md5_d_${pid}`,
                originUrl: `https://i.pximg.net/img-original/img/2026/01/01/${pid}_p0.jpg`,
                width: 800,
                height: 800,
              }],
            };
          },
        };
      }
      return null;
    },
  });

  const engine = createEngine({
    repository,
    rounds,
    scheduler,
    gates,
    admission,
    fetchRecords: fetcher.fetchAccountRecords,
    authorization: async () => null,
    pixivCapacity: () => 0,
    siteCapacity: (site) => (site === 'Y' ? 1 : 0),
    accountsOf: (artistId) => identity.listAccounts(artistId),
    pairs: {
      cover: async () => ({ ok: true }),
      similarity: async () => ({ ok: true }),
    },
    clock: () => 1000,
  });

  const drainPromise = engine.runTasks();
  for (let i = 0; i < 25; i += 1) {
    await tick();
    if (yFetched.length === 2) break;
  }
  assert.deepEqual(
    yFetched,
    ['tag_y_1', 'tag_y_2'],
    `Tier 2 artist Y catalog must start while Tier 1 artist waits on D supplement (got ${yFetched.join(',')})`,
  );
  assert.ok(dStarted.length >= 1, 'D supplement must still be in flight');

  dGate.resolve();
  await drainPromise;

  // 验证全部 2 个 Y→D linkedPosts 仍正常准入
  const dCount = db.prepare("SELECT COUNT(*) AS n FROM work_source WHERE source = 'D'").get().n;
  assert.equal(dCount, 2, 'all Y→D supplement linkedPosts must still be admitted');
});
