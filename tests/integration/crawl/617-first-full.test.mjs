// seq 617 / 835：新增账号首次全历史抓取；完成后必须记录 first_full_done=1。
// 用户裁定（第二阶段 ①③）：链接导入成功后对应账号立即首次全量；
// 其他既有账号不得重复全量；完成状态须与实际抓取一致，失败/未完成保持未完成。
// 现状核对：crawl/startup.js:13 只取 listAccounts(artistId)[0]，engine 完成后
// 只 scheduler.complete(task.id)，无任何生产调用 setAccountFirstFullDone(id, true)。
import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine, yRecord } from '../../unit/crawl/_crawl-fixture.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { registerArtist, writeBinding } from '../../../src/server/identity/binding.js';
import { createCrawlStartup } from '../../../src/server/crawl/startup.js';

function startupOf(crawl, identity) {
  const wakeups = [];
  const startup = createCrawlStartup({
    rounds: crawl.rounds, identityRepo: identity, scheduler: crawl.scheduler, queue: crawl.queue,
    publish: () => {}, wake: () => wakeups.push(1),
  });
  return { startup, wakeups };
}

function firstTask(crawl) {
  const [task] = crawl.repository.listTasksByStatus(['queued', 'running', 'yielding'], { excludeRescans: true });
  return task;
}

test('617 新账号首次抓取使用 full_history，成功后记录 first_full_done=1', async (t) => {
  const crawl = setupCrawl(t);
  const identity = createIdentityRepository(crawl.db);
  const artistId = registerArtist(identity, { selected: true });
  writeBinding(identity, {
    artistId, platform: 'Y', accountUid: '501', displayName: '新画师', origin: 'manual',
  });
  const { startup } = startupOf(crawl, identity);
  await startup.register(Promise.resolve());

  const task = firstTask(crawl);
  assert.ok(task, '新账号绑定后必须立即登记首次抓取任务');
  assert.equal(task.scope, 'full_history', '新账号首次必须全量');

  const engine = createTestEngine(crawl, {
    accountsOf: identity.listAccounts,
    fetchRecords: async () => [yRecord(1)],
  });
  await engine.runTasks();

  assert.equal(crawl.repository.getTask(task.id).status, 'done', '首次全量任务须成功完成');
  const [account] = identity.listAccounts(artistId);
  assert.equal(account.first_full_done, 1, '成功后必须记录首次全量完成，当前从未写入');
});

test('617 已完成首次全量的既有账号再次登记只跑增量', async (t) => {
  const crawl = setupCrawl(t);
  const identity = createIdentityRepository(crawl.db);
  const artistId = registerArtist(identity, { selected: true });
  writeBinding(identity, {
    artistId, platform: 'Y', accountUid: '502', displayName: '既有画师', origin: 'manual',
  });
  const [account] = identity.listAccounts(artistId);
  identity.setAccountFirstFullDone(account.id, 1);

  const { startup } = startupOf(crawl, identity);
  await startup.register(Promise.resolve());
  const task = firstTask(crawl);
  assert.equal(task.scope, 'incremental', '既有已完成账号不得重复全量');
});

test('617 既有画师新增第二账号时，该账号首次仍须全量', async (t) => {
  const crawl = setupCrawl(t);
  const identity = createIdentityRepository(crawl.db);
  const artistId = registerArtist(identity, { selected: true });
  writeBinding(identity, {
    artistId, platform: 'Y', accountUid: '503', displayName: '既有画师', origin: 'manual',
  });
  const [done] = identity.listAccounts(artistId);
  identity.setAccountFirstFullDone(done.id, 1);
  writeBinding(identity, {
    artistId, platform: 'P', accountUid: '9001', displayName: 'pixiv_artist', origin: 'manual',
  });

  const { startup } = startupOf(crawl, identity);
  await startup.register(Promise.resolve());
  const task = firstTask(crawl);
  assert.equal(task.scope, 'full_history', '新绑定的第二账号仍须首次全量，不能只看第一个账号');
});

test('617 首次全量失败时不得记录完成位', async (t) => {
  const crawl = setupCrawl(t);
  const identity = createIdentityRepository(crawl.db);
  const artistId = registerArtist(identity, { selected: true });
  writeBinding(identity, {
    artistId, platform: 'Y', accountUid: '504', displayName: '失败画师', origin: 'manual',
  });
  const { startup } = startupOf(crawl, identity);
  await startup.register(Promise.resolve());
  const task = firstTask(crawl);

  const engine = createTestEngine(crawl, {
    accountsOf: identity.listAccounts,
    fetchRecords: async () => { throw new Error('upstream unavailable'); },
  });
  await engine.runTasks();

  assert.notEqual(crawl.repository.getTask(task.id).status, 'done', '抓取失败不得标成功');
  const [account] = identity.listAccounts(artistId);
  assert.equal(account.first_full_done, 0, '失败时完成位必须保持未完成');
});

test('617 首次全量中部分详情失败时不得记录完成位', async (t) => {
  const crawl = setupCrawl(t);
  const identity = createIdentityRepository(crawl.db);
  const artistId = registerArtist(identity, { selected: true });
  writeBinding(identity, {
    artistId, platform: 'Y', accountUid: '505', displayName: '部分失败画师', origin: 'manual',
  });
  const { startup } = startupOf(crawl, identity);
  await startup.register(Promise.resolve());
  const task = firstTask(crawl);

  const engine = createTestEngine(crawl, {
    accountsOf: identity.listAccounts,
    fetchRecords: async () => [yRecord(1), { ...yRecord(2), onlineValidDetail: false }],
  });
  await engine.runTasks();

  assert.equal(crawl.repository.getTask(task.id).status, 'done', '列表遍历完成仍按真实结果收尾');
  const [account] = identity.listAccounts(artistId);
  assert.equal(account.first_full_done, 0, '本轮存在详情失败（未完整核实）不得写完成位');
});
