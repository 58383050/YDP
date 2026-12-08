import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine } from '../../unit/crawl/_crawl-fixture.js';
import { fakePixiv } from '../platform/_fixture.js';
import { stubPool } from '../platform/_refresh-helpers.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createPixivClient } from '../../../src/server/platform/adapters/pixiv.js';
import { createCounters } from '../../../src/server/crawl/counters.js';
import { createSettlement } from '../../../src/server/crawl/settlement.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';
import { createTaskView } from '../../../src/server/crawl/task-view.js';

test('199 counts complete online P details once per PID, excluding cached and incomplete records', async (t) => {
  const fake = await fakePixiv(t);
  const page = { width: 10, height: 20, urls: { original: 'https://i.pximg.net/5_p0.jpg' } };
  fake.state.illustPages = { 5: [page], 6: [page, null], 8: [page] };
  fake.state.illustPageCounts = { 8: 2 };
  const client = createPixivClient({ origin: fake.origin });
  const fetcher = createRecordFetcher({
    login: { cookiesFor: () => 'PHPSESSID=777_sid-ok-1' },
    clients: () => client,
    pool: stubPool(),
  });
  const crawl = setupCrawl(t);
  const round = crawl.rounds.ensureStartupRound();
  const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  const cached = { source: 'P', sourcePid: '7', pages: [{ resolution: '10x20' }] };
  const engine = createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'P', accountUid: '42' }],
    fetchRecords: async () => [...await fetcher.fetchIllustRecords('P', '42', [5, 6, 5, 8], 'auth-1'), cached],
  });
  await engine.executeTask(task);
  const repository = crawl.repository;
  const settlement = createSettlement({ repository, listVersions: createVersions(crawl.db).listByWork });
  const counters = createCounters({ repository, settlement });
  assert.equal(counters.roundMetrics(round.id).sources.P.validDetail, 1);
});


test('199 cached-only P round reports a known zero while the re-checked work stays in the round check count', async (t) => {
  const crawl = setupCrawl(t);
  const { repository, rounds, scheduler } = crawl;
  const record = { source: 'P', sourcePid: '7', pages: [{ resolution: '10x20' }], onlineValidDetail: false };
  let input = { ...record, onlineValidDetail: true };
  const engine = createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'P', accountUid: '42' }],
    fetchRecords: async () => [input],
  });
  async function run() {
    const round = rounds.ensureStartupRound();
    const { task } = scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
    await engine.executeTask(task);
    return round;
  }
  const first = await run();
  input = record;
  const second = await run();
  assert.notEqual(second.id, first.id);
  // 136/G-CAND-143：本轮真实检查过的作品必须留在本轮登记里（revisited 也是检查事实），
  // 否则该来源「实际检查」会退化为未知；它不新增保留数（先前已登记），也不重新进入
  // 本轮发布集合——旧作已在首轮发布，第二轮只记 checked。
  const secondWorks = repository.listWorksByRound(second.id);
  assert.equal(secondWorks.length, 1);
  assert.equal(secondWorks[0].release_state, 'checked');
  const counters = createCounters({
    repository, settlement: createSettlement({ repository, listVersions: createVersions(crawl.db).listByWork }),
  });
  const secondMetrics = counters.roundMetrics(second.id);
  assert.equal(secondMetrics.sources.P?.validDetail, 0);
  assert.equal(secondMetrics.sources.P?.checked, 1);
  assert.equal(secondMetrics.sources.P?.retained, 0);
  assert.equal(repository.listRoundStats(second.id)[0].snapshot.artists[1].sources.P.validDetail, 0);
});

test('199 legacy known page facts leave the historical valid detail count unknown', (t) => {
  const { db, repository, rounds, scheduler, clock } = setupCrawl(t);
  const round = rounds.ensureStartupRound();
  const { task } = scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  repository.appendTaskEvent({ taskId: task.id, ts: clock(), kind: 'source_fetched', detail: { source: 'P' } });
  repository.recordPageFact({ taskId: task.id, workId: 23, ts: clock(), kind: 'page_facts_known' });
  scheduler.complete(task.id);
  assert.equal(rounds.closeIfIdle(round.id), true);
  const counters = createCounters({
    repository, settlement: createSettlement({ repository, listVersions: createVersions(db).listByWork }),
  });
  const detail = createTaskView({ db, repository, counters, artistName: () => 'Artist', clock }).taskDetail(task.id);
  assert.equal(detail.sourceProgress.find(({ key }) => key === 'P').validDetail, null);
  assert.equal(detail.lastRound.sources.find(({ key }) => key === 'P').validDetail, null);
  assert.equal(repository.listRoundStats(round.id)[0].snapshot.artists[1].sources.P?.validDetail ?? null, null);
});
