// 203（G-CAND-211 / MP03=C）：逐页完成度的分母只认真实已知页总数。
// 走真 Pixiv 适配器 + 真记录获取器 + 真引擎 + 真任务视图：基本详情 pageCount=5、页端点只回 4 条，
// 页面必须能显示 4/5，不得把响应条数 4 充作已知页总数写成 4/4。
import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine } from '../../unit/crawl/_crawl-fixture.js';
import { fakePixiv } from '../platform/_fixture.js';
import { stubPool } from '../platform/_refresh-helpers.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createPixivClient } from '../../../src/server/platform/adapters/pixiv.js';
import { createSettlement } from '../../../src/server/crawl/settlement.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';
import { createCounters } from '../../../src/server/crawl/counters.js';
import { createTaskView } from '../../../src/server/crawl/task-view.js';

test('203 基本详情 5 页、逐页只回 4 条：pageInfo 为 4/5，基本详情 1、有效详情 0', async (t) => {
  const fake = await fakePixiv(t);
  const page = { width: 10, height: 20, urls: { original: 'https://i.pximg.net/77_p0.jpg' } };
  fake.state.illustIds = ['77'];
  fake.state.illustPages = { 77: [page, page, page, page] };
  fake.state.illustPageCounts = { 77: 5 };
  const client = createPixivClient({ origin: fake.origin });
  const fetcher = createRecordFetcher({
    login: { cookiesFor: () => 'PHPSESSID=777_sid-ok-1' },
    clients: () => client,
    pool: stubPool(),
  });

  const records = await fetcher.fetchIllustRecords('P', '77', [77], 'auth-1');
  assert.equal(records[0].basicDetail, true);
  assert.equal(records[0].pagesComplete, 4);
  assert.equal(records[0].pagesTotal, 5, '分母取基本详情的真实页数，不取响应条数');
  assert.equal(records[0].onlineValidDetail, false);

  const crawl = setupCrawl(t);
  const round = crawl.rounds.ensureStartupRound();
  const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  const accounts = [{ platform: 'P', accountUid: '77' }];
  const engine = createTestEngine(crawl, {
    accountsOf: () => accounts,
    fetchRecords: async () => records,
  });
  await engine.executeTask(task);

  const counters = createCounters({
    repository: crawl.repository,
    settlement: createSettlement({
      repository: crawl.repository,
      listVersions: createVersions(crawl.db).listByWork,
    }),
  });
  const detail = createTaskView({
    db: crawl.db,
    repository: crawl.repository,
    counters,
    artistName: () => 'Artist',
    clock: crawl.clock,
    accountsOf: () => accounts,
  }).taskDetail(task.id);
  const p = detail.sourceProgress.find((row) => row.key === 'P');
  assert.equal(p.basicDetail, 1);
  assert.deepEqual(p.pageInfo, { complete: 4, total: 5 }, '页面显示 4/5，不是 4/4');
  assert.equal(p.validDetail, 0);
});

test('203 基本详情缺页总数：不得用本次响应条数充当已知总页数', async (t) => {
  const fake = await fakePixiv(t);
  const page = { width: 10, height: 20, urls: { original: 'https://i.pximg.net/77_p0.jpg' } };
  fake.state.illustIds = ['77'];
  fake.state.illustPages = { 77: [page, page, page, page] };
  // 成功基本详情但缺 pageCount：总页数不可可靠获知。
  fake.state.omitIllustPageCount = true;
  const client = createPixivClient({ origin: fake.origin });
  const fetcher = createRecordFetcher({
    login: { cookiesFor: () => 'PHPSESSID=777_sid-ok-1' },
    clients: () => client,
    pool: stubPool(),
  });

  const records = await fetcher.fetchIllustRecords('P', '77', [77], 'auth-1');
  assert.equal(records[0].basicDetail, true);
  assert.equal(records[0].pagesComplete, 4);
  assert.equal(records[0].pagesTotal, null, '缺已知页总数时如实未知，不取响应条数');
  assert.equal(records[0].onlineValidDetail, false);

  const crawl = setupCrawl(t);
  const round = crawl.rounds.ensureStartupRound();
  const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  const accounts = [{ platform: 'P', accountUid: '77' }];
  const engine = createTestEngine(crawl, {
    accountsOf: () => accounts,
    fetchRecords: async () => records,
  });
  await engine.executeTask(task);

  const counters = createCounters({
    repository: crawl.repository,
    settlement: createSettlement({
      repository: crawl.repository,
      listVersions: createVersions(crawl.db).listByWork,
    }),
  });
  const detail = createTaskView({
    db: crawl.db,
    repository: crawl.repository,
    counters,
    artistName: () => 'Artist',
    clock: crawl.clock,
    accountsOf: () => accounts,
  }).taskDetail(task.id);
  const p = detail.sourceProgress.find((row) => row.key === 'P');
  assert.equal(p.basicDetail, 1);
  assert.equal(counters.roundSnapshot(round.id, { now: crawl.clock() }).sources.P.pidPages, undefined);
  assert.deepEqual(p.pidPages, [{ pid: '77', complete: 4, total: null }]);
  assert.equal(p.pageInfo, null, '总页数未知时逐页完成度整体未知，不写成 4/4');
  assert.equal(p.validDetail, 0);
});
