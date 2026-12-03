// 严格筛选集成：marker、补回与下载状态经 HTTP 进入同一个排序投影。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createWaterfallEnv } from './_waterfall-fixture.js';
import { createRoutes } from '../../../src/server/http/routes.js';
import { createEventStream } from '../../../src/server/artist-panel/stream.js';
import { createDpyRepository } from '../../../src/server/dpy/repository.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createHandler } from '../../../src/server/http.js';
import { listenFree } from '../_listen.js';

function seedEarlierAttempt(env, { artistId, workId, sourcePid, success = false }) {
  const earlier = env.crawlRepo.createRound({ batchId: `earlier-${workId}`, kind: 'incremental', startedAt: 1000 });
  const task = env.crawlRepo.createTask({ roundId: earlier.id, artistId, tier: 1, scope: 'incremental', now: 1000 });
  env.crawlRepo.recordWork({ roundId: earlier.id, source: 'Y', workId, artistId, releaseState: 'candidate', now: 1000 });
  if (success) {
    env.crawlRepo.appendTaskEvent({
      taskId: task.id,
      ts: 1000,
      kind: 'pair',
      detail: { workId, source: 'Y', sourcePid, coverOk: true, similarityOk: true },
    });
  }
  return earlier;
}

test('653/756 严格模式：已在盘的补回作品在 DPY 边界前后都排除', async (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  env.identityRepo.addAccount({ artistId, platform: 'Y', accountUid: 'y1' });
  const dpyRepo = createDpyRepository(env.db, { clock: env.clock });
  const releasedRound = env.crawlRepo.createRound({ batchId: 'rescan', kind: 'full-rescan', startedAt: 2000 });

  const w0 = env.seed.work({ source: 'Y', sourcePid: '0', postedAt: 100 });
  const wSeen = env.seed.work({ source: 'Y', sourcePid: '1', postedAt: 50 });
  const wRecovery = env.seed.work({ source: 'Y', sourcePid: '2', postedAt: 50 });
  const wSuccess = env.seed.work({ source: 'Y', sourcePid: '3', postedAt: 50 });
  const wGate = env.seed.work({ source: 'Y', sourcePid: '4', postedAt: 50 });
  const wNew = env.seed.work({ source: 'Y', sourcePid: '5', postedAt: 150 });
  const wBoth = env.seed.work({ source: 'Y', sourcePid: '6', postedAt: 50 });
  const intactBefore = env.seed.work({ source: 'Y', sourcePid: '8', postedAt: 50 });
  const intactAfter = env.seed.work({ source: 'Y', sourcePid: '9', postedAt: 150 });

  seedEarlierAttempt(env, { artistId, workId: wRecovery, sourcePid: '2' });
  seedEarlierAttempt(env, { artistId, workId: wSuccess, sourcePid: '3', success: true });
  seedEarlierAttempt(env, { artistId, workId: wBoth, sourcePid: '6', success: true });
  seedEarlierAttempt(env, { artistId, workId: intactBefore, sourcePid: '8' });
  seedEarlierAttempt(env, { artistId, workId: intactAfter, sourcePid: '9' });
  for (const workId of [wSeen, wRecovery, wSuccess, wNew, intactBefore, intactAfter]) {
    env.seed.release({ roundId: releasedRound.id, artistId, source: 'Y', workId });
  }
  env.crawlRepo.recordWork({ roundId: releasedRound.id, source: 'Y', workId: wGate, artistId, releaseState: 'gate_pending', now: 2000 });
  env.crawlRepo.recordWork({ roundId: releasedRound.id, source: 'Y', workId: wBoth, artistId, releaseState: 'gate_pending', now: 2000 });
  for (const workId of [intactBefore, intactAfter]) {
    env.seed.localFile({
      artistId, relPath: `artist/${workId}.jpg`, owned: 1, present: 1,
      versionId: env.seed.versionIdOf(workId),
    });
  }
  env.db.prepare('INSERT INTO dpy_marker (artist_id, platform, boundary_work_id, updated_at) VALUES (?, ?, ?, ?)')
    .run(artistId, 'Y', w0, env.clock());

  const stream = createEventStream();
  // R2-B08：瀑布流域由组合根装配一次（marker 在此注入），HTTP 域只收该实例。
  const waterfallDomain = createWaterfallDomain({
    db: env.db,
    identityRepo: env.identityRepo,
    crawlRepo: env.crawlRepo,
    libraryRepo: env.libraryRepo,
    adapterRegistry: env.adapterRegistry,
    markers: () => dpyRepo.listMarkers([artistId]),
    clock: env.clock,
  });
  const routes = createRoutes({
    repo: env.identityRepo,
    library: { repo: env.libraryRepo, pathConfig: { root: () => '/lib-root' }, scanner: {}, presence: {}, repairApproval: null },
    health: { repo: {}, clock: env.clock },
    stream,
    societies: null,
    logJournal: {}, logQuery: {}, logDiagnostics: {},
    crawlQueue: {}, portObserver: null,
    crawlRepo: env.crawlRepo,
    crawlVersions: { listByWork: () => [] },
    db: env.db,
    clock: env.clock,
    review: {}, ai: {},
    platformRepo: {}, platformLogin: {}, platformClient: () => ({}),
    dpyComputation: { mark: () => ({}) },
    waterfallDomain,
    similarityRead: null,
    similarityDrive: null,
  }, { getServer: () => server, getInflight: () => 0 });
  const server = http.createServer(createHandler({ routes, staticRoot: env.dir }));
  const port = await listenFree(server);
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const res = await fetch(`http://127.0.0.1:${port}/api/waterfall?strict=strict`);
  assert.equal(res.status, 200);
  const { items } = await res.json();
  assert.deepEqual(items.map((item) => item.workId), [wRecovery, wNew]);
});

// r15-04 S-01：补回判定只消费抓取域公开投影——轮次事实以 roundFacts 出料（startedAt），
// 瀑布流侧不再读 crawl_round 存储列名（started_at）。抽掉 crawl_round 存储行读面时判定不变；
// 把公开投影整体拿掉时判定才失效，证明唯一读取面就是它。
test('756 补回只依赖公开轮次投影：抽掉存储行读面不影响，抽掉公开面即失效', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const releasedRound = env.crawlRepo.createRound({ batchId: 'rescan', kind: 'full-rescan', startedAt: 2000 });
  const workId = env.seed.work({ source: 'Y', sourcePid: '7', postedAt: 50 });
  seedEarlierAttempt(env, { artistId, workId, sourcePid: '7' });
  env.seed.release({ roundId: releasedRound.id, artistId, source: 'Y', workId });

  // 公开投影的形状：只有 kind 与 startedAt，不含任何存储列名。
  const facts = env.crawlRepo.roundFacts(releasedRound.id);
  assert.deepEqual(Object.keys(facts).sort(), ['kind', 'startedAt']);
  assert.equal(facts.startedAt, 2000);
  assert.equal(env.recovery.recoveryOf(workId), true, '公开投影就位时补回成立');

  // 抓取域存储行读面整体缺席也不影响：本层只经 roundFacts，不经 getRound（SELECT * 存储行）。
  delete env.crawlRepo.getRound;
  assert.equal(env.recovery.recoveryOf(workId), true, '补回判定不依赖 crawl_round 存储行读面');

  // 抽掉公开投影：补回判定如实失效（不静默回落存储行）。
  env.crawlRepo.roundFacts = () => null;
  assert.equal(env.recovery.recoveryOf(workId), false, '唯一读取面缺席即无补回事实');
});
