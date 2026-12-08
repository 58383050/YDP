// 139/140/141（G-CAND-146/147/148 / F-08）：生产任务详情的逐 UID 状态必须读画师真实账号行。
// 经 createDashboardServices 装配出的 GET /api/dashboard/tasks/:id（不是测试注入账号的旁路），
// 两个 P UID 的抓取事实都能出现在 uidStates；无 UID 的画师如实给 no_uid。
import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine } from '../../unit/crawl/_crawl-fixture.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createDashboardServices } from '../../../src/server/crawl/dashboard-services.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';

const pRecord = (pid) => ({
  source: 'P',
  sourcePid: String(pid),
  originUrl: `https://www.pixiv.net/artworks/${pid}`,
  pages: [{ resolution: '10x20' }],
  basicDetail: true,
  pagesComplete: 1,
  pagesTotal: 1,
  onlineValidDetail: true,
});

function taskDetailRoute(crawl, identity) {
  const routes = createDashboardServices({
    db: crawl.db,
    repository: crawl.repository,
    listVersions: createVersions(crawl.db).listByWork,
    identity,
    clock: crawl.clock,
  });
  const route = routes.find((r) => r.method === 'GET' && r.path === '/api/dashboard/tasks/:id');
  assert.ok(route, '生产装配必须产出任务详情 GET 路由');
  return (taskId) => route.handler({ params: { id: String(taskId) } });
}

async function waitFor(predicate) {
  for (let i = 0; i < 200; i += 1) {
    if (predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  throw new Error('waitFor_timeout');
}

test('139 生产任务详情接真实账号：尚未取数的 UID 也来自画师账号行，聚合为待确认', async (t) => {
  const crawl = setupCrawl(t);
  const identity = createIdentityRepository(crawl.db);
  const artistId = identity.createArtist({ status: 'confirmed' });
  identity.addAccount({ artistId, platform: 'P', accountUid: '42' });
  identity.addAccount({ artistId, platform: 'P', accountUid: '43' });

  let release43 = null;
  const engine = createTestEngine(crawl, {
    accountsOf: (id) => identity.listAccounts(id),
    fetchRecords: async (_platform, uid) => {
      if (uid === '43') {
        await new Promise((resolve) => { release43 = resolve; });
        return [pRecord(6)];
      }
      return [pRecord(5)];
    },
  });
  const round = crawl.rounds.ensureStartupRound();
  const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId, scope: 'incremental' });
  const running = engine.executeTask(task);
  await waitFor(() => release43 != null);

  // 43 尚无取数事实：若生产视图没接账号行，这个 UID 会整行消失。
  const detail = await taskDetailRoute(crawl, identity)(task.id);
  const p = detail.sourceProgress.find((row) => row.key === 'P');
  assert.deepEqual(p.uidStates, [
    { uid: '42', state: 'active' }, { uid: '43', state: 'pending' },
  ]);
  assert.equal(p.aggregateState, 'pending');

  release43();
  await running;
  const finished = await taskDetailRoute(crawl, identity)(task.id);
  const done = finished.sourceProgress.find((row) => row.key === 'P');
  assert.deepEqual(done.uidStates, [
    { uid: '42', state: 'active' }, { uid: '43', state: 'active' },
  ]);
  assert.equal(done.aggregateState, 'ok');
  assert.equal(done.candidates, 2);
  assert.equal(done.processed, 2);
});

test('139 无 UID 画师的生产任务详情如实给 no_uid，不编造 UID 行', async (t) => {
  const crawl = setupCrawl(t);
  const identity = createIdentityRepository(crawl.db);
  const artistId = identity.createArtist({ status: 'confirmed' });
  const round = crawl.rounds.ensureStartupRound();
  const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId, scope: 'incremental' });

  const detail = await taskDetailRoute(crawl, identity)(task.id);
  const p = detail.sourceProgress.find((row) => row.key === 'P');
  assert.equal(p.aggregateState, 'no_uid');
  assert.deepEqual(p.uidStates, []);
  assert.equal(p.candidates, null);
});
