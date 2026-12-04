import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine } from '../../unit/crawl/_crawl-fixture.js';
import { fakePixiv } from '../platform/_fixture.js';
import { stubPool } from '../platform/_refresh-helpers.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createPixivClient } from '../../../src/server/platform/adapters/pixiv.js';
import { createArtistCrawlRead } from '../../../src/server/crawl/artist-panel-read.js';

for (const outcome of ['failed catalog', 'pending pages']) {
  test(`74 another artist's ${outcome} in a shared round leaves the successful date intact`, async (t) => {
    const crawl = setupCrawl(t);
    const { db, rounds, scheduler, repository } = crawl;
    const round = rounds.ensureStartupRound();
    const tasks = [1, 2].map((artistId) =>
      scheduler.ensureTask({ roundId: round.id, artistId, scope: 'incremental' }).task);
    const engine = createTestEngine(crawl, {
      accountsOf: (artistId) => [{ platform: 'P', accountUid: String(artistId) }],
      fetchRecords: async (_platform, id) => {
        if (id === '1') return [];
        if (outcome === 'failed catalog') throw new Error('profile_all_failed:http_500');
        return [{ source: 'P', sourcePid: '7', pagesPending: true, pages: null }];
      },
    });
    for (const task of tasks) await engine.executeTask(task);
    const read = createArtistCrawlRead(db);
    assert.equal(read(1).lastSuccessAt, repository.getTask(tasks[0].id).updated_at);
    assert.equal(read(2).lastSuccessAt, null);
  });
}

test('74 page HTTP 500 gives no successful date and same-millisecond empty catalog gives one', async (t) => {
  const fake = await fakePixiv(t);
  const client = createPixivClient({ origin: fake.origin });
  const fetcher = createRecordFetcher({
    login: { cookiesFor: () => 'PHPSESSID=777_sid-ok-1' }, clients: () => client, pool: stubPool(),
  });
  async function run(artistId, clock) {
    const crawl = setupCrawl(t, { clock });
    const round = crawl.rounds.ensureStartupRound();
    const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId, scope: 'incremental' });
    const engine = createTestEngine(crawl, {
      accountsOf: () => [{ platform: 'P', accountUid: '42' }],
      fetchRecords: fetcher.fetchAccountRecords,
    });
    await engine.executeTask(task);
    return { crawl, task, lastSuccessAt: createArtistCrawlRead(crawl.db)(artistId).lastSuccessAt };
  }
  fake.state.illustIds = [5];
  fake.state.pages500 = true;
  let ticks = 100;
  const bad = await run(1, () => ++ticks);
  assert.ok(fake.requests.some(({ path }) => path === '/ajax/illust/5/pages'));
  assert.ok(bad.crawl.repository.listTaskEvents(bad.task.id).some(({ kind }) => kind === 'page_facts_pending'));
  assert.equal(bad.lastSuccessAt, null);
  fake.state.illustIds = [];
  const good = await run(1, () => 200);
  const completed = good.crawl.repository.getTask(good.task.id);
  assert.equal(completed.updated_at, completed.created_at);
  assert.equal(good.lastSuccessAt, 200);
});
