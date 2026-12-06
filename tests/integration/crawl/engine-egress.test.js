// 抓取出网链集成（seq 1032/1033/615/818-B04-R4 供给面；真假站 socket + 池替身，替身契约与真池一致）。
// 判定面：engine 取数链的池任务形态（tier:'background'，方案 §11 P2）与画师级失败隔离。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine, yRecord } from '../../unit/crawl/_crawl-fixture.js';
import { fakePixiv } from '../platform/_fixture.js';
import { stubPool } from '../platform/_refresh-helpers.js';
import { createPixivClient } from '../../../src/server/platform/adapters/pixiv.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';

test('1032 抓取任务的请求一律以 background tier 过池（G04 后台持续进行；前台类目＝预览/下载归 B05/B06）', async (t) => {
  const fakeP = await fakePixiv(t);
  fakeP.state.illustIds = [5];
  fakeP.state.illustPages = {
    5: [{ urls: { original: 'https://i.pximg.net/img-original/img/5_p0.jpg' }, width: 10, height: 20 }],
  };
  const crawl = setupCrawl(t);
  const pool = stubPool();
  // fakePixiv 夹具默认会话 Cookie（PHPSESSID=777_sid-ok-1，见 _fixture.js）；缺失即 requires_login。
  const login = { cookiesFor: () => 'PHPSESSID=777_sid-ok-1' };
  const clients = (source) => (source === 'P' ? createPixivClient({ origin: fakeP.origin }) : null);
  const recordFetcher = createRecordFetcher({ login, clients, pool });
  const engine = createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'P', accountUid: '777', firstFullDone: 1 }],
    fetchRecords: (platform, targetUid, authUid) => recordFetcher.fetchAccountRecords(platform, targetUid, authUid),
    authorization: () => ({ accountUid: 'auth-9' }),
  });
  const round = crawl.rounds.ensureStartupRound();
  const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  await engine.executeTask(task);
  assert.ok(pool.calls.length >= 1, 'P 取数经池请求链');
  for (const call of pool.calls) {
    assert.equal(call.tier, 'background', '抓取请求一律 background tier');
    assert.equal(call.kind, 'ajax');
    assert.equal(call.accountUid, 'auth-9', '池账号隔离用授权身份');
  }
  // 取得的作品资料走统一准入（594 单一实现）并入候选集（636 扫描期口径）
  const works = crawl.db.prepare('SELECT * FROM crawl_work').all();
  assert.equal(works.length, 1);
  assert.equal(works[0].source, 'P');
});

test('1098 crawl catalog routes D and Y through their platform exits', async (t) => {
  for (const [platform, accountUid, port] of [['D', '123', 7907], ['Y', 'artist_tag', 8377]]) {
    const crawl = setupCrawl(t);
    const fetcher = createRecordFetcher({
      auxiliaryEgressOf: (source) => ({ kind: 'port', port: source === 'D' ? 7907 : 8377 }),
      clients: () => ({
        fetchPosts: async ({ egress }) => egress?.port === port
          ? { ok: true, works: [{ sourcePid: '123', width: 640, height: 640 }] }
          : { ok: false, outcome: 'connection' },
      }),
    });
    const engine = createTestEngine(crawl, {
      accountsOf: () => [{ platform, accountUid, firstFullDone: 1 }],
      fetchRecords: fetcher.fetchAccountRecords,
    });
    const round = crawl.rounds.ensureStartupRound();
    const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
    await engine.executeTask(task);
    assert.equal(crawl.repository.getTask(task.id).status, 'done', platform);
  }
});

test('615 批量抓取多位画师时某一画师失败不能卡住其余画师；失败任务之后再重试成功', async (t) => {
  const crawl = setupCrawl(t);
  let attempts = 0;
  const engine = createTestEngine(crawl, {
    accountsOf: (artistId) => [{ platform: 'Y', accountUid: `u${artistId}`, firstFullDone: 1 }],
    fetchRecords: async (platform, uid) => {
      if (uid === 'u1') {
        attempts += 1;
        if (attempts === 1) throw new Error('artist_down');
        return [yRecord(10)];
      }
      return [yRecord(20)];
    },
  });
  const round = crawl.rounds.ensureStartupRound();
  const a = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' }).task;
  const b = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 2, scope: 'incremental' }).task;
  await engine.runTasks();
  assert.equal(crawl.repository.getTask(b.id).status, 'done', '画师 2 不被画师 1 失败卡住');
  assert.equal(crawl.repository.getTask(a.id).status, 'done', '失败任务在后续 drain 重试成功');
  assert.equal(attempts, 2, '自动重试发生且成功后收尾');
});

test('1033 复用（integration）：第二次运行被调方计算调用计数为 0（配对记录/revisited 双闸）', async (t) => {
  const crawl = setupCrawl(t);
  let coverCalls = 0;
  const records = [yRecord(10)];
  const pairs = {
    findRecord: () => null,
    cover: async () => { coverCalls += 1; return { ok: true }; },
    similarity: async () => ({ ok: true }),
  };
  const base = {
    accountsOf: () => [{ platform: 'Y', accountUid: 'u1', firstFullDone: 1 }],
    fetchRecords: async () => records,
    pairs,
  };
  const engine = createTestEngine(crawl, base);
  const round = crawl.rounds.ensureStartupRound();
  const first = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' }).task;
  await engine.executeTask(first);
  assert.equal(coverCalls, 1);
  const second = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' }).task;
  await engine.executeTask(second);
  assert.equal(coverCalls, 1, '已准入且内容未变 → revisited → 不重算不重投');
});
