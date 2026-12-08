// 135（G-CAND-142）：同一轮续跑沿已冻结的边界与游标；来源遍历结束必须有真实目录依据。
// 前半：真库 + 真 engine + 真 task-view，第一轮在 9002 边界让位，第二轮来源新到 9004，
// 已冻结的「本轮边界」仍是 9003（不被新响应首条改写）。
// 后半：真回环 HTTP 目录夹具 + 真 Y 适配器 + 真记录获取器，21 条记录必须两页取全。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { setupCrawl, createTestEngine, yRecord } from '../../unit/crawl/_crawl-fixture.js';
import { createSettlement } from '../../../src/server/crawl/settlement.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';
import { createCounters } from '../../../src/server/crawl/counters.js';
import { createTaskView } from '../../../src/server/crawl/task-view.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createMoebooruClient } from '../../../src/server/platform/adapters/yandere.js';
import { listenFree } from '../_listen.js';

function viewOf(crawl, accounts) {
  const counters = createCounters({
    repository: crawl.repository,
    settlement: createSettlement({
      repository: crawl.repository,
      listVersions: createVersions(crawl.db).listByWork,
    }),
  });
  return createTaskView({
    db: crawl.db,
    repository: crawl.repository,
    counters,
    artistName: () => 'Artist',
    clock: crawl.clock,
    accountsOf: () => accounts,
  });
}

function yRowOf(crawl, taskId, accounts) {
  return viewOf(crawl, accounts).taskDetail(taskId).sourceProgress.find((row) => row.key === 'Y');
}

test('135 同轮 Y 续跑保留冻结边界：新响应首条 9004 不改写本轮边界 9003', async (t) => {
  const crawl = setupCrawl(t);
  const accounts = [{ platform: 'Y', accountUid: 'y1' }];
  const realScheduler = crawl.scheduler;
  let boundaries = 0;
  const scheduler = {
    ...realScheduler,
    // 第一个作品步进放行，第二个步进让位（模拟同轮中断/恢复）。
    atBoundary(task) {
      boundaries += 1;
      if (boundaries !== 2) return false;
      crawl.repository.updateTask(task.id, { status: 'yielding' });
      return true;
    },
  };
  let records = [yRecord(9003), yRecord(9002), yRecord(9001)];
  const engine = createTestEngine({ ...crawl, scheduler }, {
    accountsOf: () => accounts,
    fetchRecords: async () => records,
  });

  const round = crawl.rounds.ensureStartupRound();
  const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  await engine.executeTask(task);
  const first = yRowOf(crawl, task.id, accounts);
  assert.equal(first.done, 'unfinished');
  assert.equal(first.boundary, '9003');
  assert.equal(first.cursor, '9003');

  // 同一任务行交回执行引擎，来源新到 9004；已冻结边界与已处理游标不得被改写。
  records = [yRecord(9004), yRecord(9003), yRecord(9002), yRecord(9001)];
  crawl.repository.updateTask(task.id, { status: 'running' });
  await engine.executeTask(crawl.repository.getTask(task.id));

  const second = yRowOf(crawl, task.id, accounts);
  assert.equal(second.boundary, '9003', '本轮边界是第一轮冻结值，不取新响应首条');
  assert.equal(second.cursor, '9001', '游标只按真实处理位置推进');
  assert.equal(second.done, 'finished');
});

test('135 Y 整账号目录按原件 page 分页取全：21 条记录打两页（第二页短页）后才有遍历结束依据', async (t) => {
  const posts = Array.from({ length: 21 }, (_, index) => ({
    id: 9001 + index,
    md5: `md5-${index}`,
    file_url: `https://y.example.test/${9001 + index}.jpg`,
    width: 800,
    height: 600,
  }));
  const requests = [];
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname !== '/post.json') return res.writeHead(404).end();
    // 冻结原件 searchURI（:6044-6052）对未声明 paginate 的站点用 1 起的 page 参数。
    const pageNo = Number(url.searchParams.get('page') ?? 1);
    const limit = Number(url.searchParams.get('limit') ?? 20);
    requests.push({ page: url.searchParams.get('page'), limit });
    const page = posts.slice((pageNo - 1) * limit, (pageNo - 1) * limit + limit);
    return res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(page));
  });
  const port = await listenFree(server);
  t.after(() => new Promise((resolve) => {
    server.close(resolve);
    server.closeAllConnections();
  }));

  const origin = `http://127.0.0.1:${port}`;
  const client = createMoebooruClient({ origin });
  const fetcher = createRecordFetcher({
    clients: () => client,
    pool: { run: async (_task, fn) => { const result = await fn(null, 0, null); return { ...result, port: 0 }; } },
  });
  const records = await fetcher.fetchAccountRecords('Y', 'audit-artist', undefined);

  assert.equal(records.length, 21, '一页 20 条不得被当成全部目录');
  assert.deepEqual(requests.map((r) => r.page), ['1', '2'], '按 page 逐页取到短页为止');
  assert.equal(records[20].sourcePid, '9021');
});

test('135 Y 目录后续页协议不兼容：不得把部分页写成遍历结束', async (t) => {
  const posts = Array.from({ length: 20 }, (_, index) => ({
    id: 9101 + index,
    md5: `md5b-${index}`,
    file_url: `https://y.example.test/${9101 + index}.jpg`,
    width: 800,
    height: 600,
  }));
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname !== '/post.json') return res.writeHead(404).end();
    const pageNo = Number(url.searchParams.get('page') ?? 1);
    if (pageNo > 1) {
      return res.writeHead(200, { 'Content-Type': 'application/json' })
        .end(JSON.stringify({ error: 'no_valid_catalog' }));
    }
    return res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(posts));
  });
  const port = await listenFree(server);
  t.after(() => new Promise((resolve) => {
    server.close(resolve);
    server.closeAllConnections();
  }));

  const client = createMoebooruClient({ origin: `http://127.0.0.1:${port}` });
  const fetcher = createRecordFetcher({
    clients: () => client,
    pool: { run: async () => { throw new Error('Y 目录不经端口池'); } },
  });
  await assert.rejects(
    () => fetcher.fetchAccountRecords('Y', 'audit-artist', undefined),
    /posts_failed:read_failed/,
    '后续页无合法目录正文＝无法证明取全，必须失败而非完成',
  );

  const crawl = setupCrawl(t);
  const accounts = [{ platform: 'Y', accountUid: 'y1' }];
  const engine = createTestEngine(crawl, {
    accountsOf: () => accounts,
    fetchRecords: () => fetcher.fetchAccountRecords('Y', 'y1', undefined),
  });
  const round = crawl.rounds.ensureStartupRound();
  const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  await engine.executeTask(task);

  assert.equal(crawl.repository.getTask(task.id).status, 'failed_retryable', '无完整目录依据＝可重试失败');
  const y = yRowOf(crawl, task.id, accounts);
  assert.equal(y.done, 'unfinished', '不得把两页中的一页写成遍历结束');
  assert.equal(y.checked, null, '未完成遍历时没有本轮检查数');
});

test('135 Y 目录后续页含不可解析条目：短页不得作为遍历结束依据', async (t) => {
  const posts = Array.from({ length: 20 }, (_, index) => ({
    id: 9201 + index,
    md5: `md5c-${index}`,
    file_url: `https://y.example.test/${9201 + index}.jpg`,
    width: 800,
    height: 600,
  }));
  // 第 2 页仍是 200 + {posts,tags} 外壳，但条目不可解析：全坏 / 一好一坏。
  const brokenPages = {
    'only-null': [null],
    'null-short': [
      { id: 9301, md5: 'ok-9301', file_url: 'https://y.example.test/9301.jpg', width: 800, height: 600 },
      null,
    ],
  };
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname !== '/post.json') return res.writeHead(404).end();
    const pageNo = Number(url.searchParams.get('page') ?? 1);
    const body = pageNo > 1
      ? { posts: brokenPages[url.searchParams.get('tags')] ?? [], tags: {} }
      : posts;
    return res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
  });
  const port = await listenFree(server);
  t.after(() => new Promise((resolve) => {
    server.close(resolve);
    server.closeAllConnections();
  }));

  const client = createMoebooruClient({ origin: `http://127.0.0.1:${port}` });
  const fetcher = createRecordFetcher({
    clients: () => client,
    pool: { run: async () => { throw new Error('Y 目录不经端口池'); } },
  });

  const raw = await client.fetchPosts({ tags: 'null-short', fullCatalog: true });
  assert.equal(raw.ok, false, '损坏条目＝目录页不可信');
  assert.equal(raw.works.length, 0, '损坏页不得带出部分作品');

  for (const tag of ['only-null', 'null-short']) {
    await assert.rejects(
      () => fetcher.fetchAccountRecords('Y', tag, undefined),
      /posts_failed:read_failed/,
      '后续页条目损坏＝无法证明目录取全，必须失败而非完成',
    );

    const crawl = setupCrawl(t);
    const accounts = [{ platform: 'Y', accountUid: tag }];
    const engine = createTestEngine(crawl, {
      accountsOf: () => accounts,
      fetchRecords: () => fetcher.fetchAccountRecords('Y', tag, undefined),
    });
    const round = crawl.rounds.ensureStartupRound();
    const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
    await engine.executeTask(task);

    assert.equal(crawl.repository.getTask(task.id).status, 'failed_retryable');
    const y = yRowOf(crawl, task.id, accounts);
    assert.equal(y.done, 'unfinished', '损坏后续页不得写成遍历结束');
    assert.equal(y.checked, null, '未完成遍历时没有本轮检查数');
    assert.equal(
      crawl.db.prepare('SELECT count(*) AS n FROM work_source').get().n,
      0,
      '损坏页不得留下部分目录记录',
    );
  }
});

test('135 Y 目录条目 id 不是正整数：非作品 ID 不得写入库与 Y 游标，损坏页不得报遍历结束', async (t) => {
  const posts = Array.from({ length: 20 }, (_, index) => ({
    id: 9401 + index,
    md5: `md5d-${index}`,
    file_url: `https://y.example.test/${9401 + index}.jpg`,
    width: 800,
    height: 600,
  }));
  // 第 2 页 200 + {posts,tags} 外壳；id 依次是布尔、数组、数字字符串、小数、缺失。
  // undefined 经 JSON.stringify 变成「无 id 字段」，与其余样本共用同一条身份判定。
  const damagedIds = {
    boolean: true,
    array: [9421],
    string: '9421',
    fraction: 9421.5,
    missing: undefined,
  };
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname !== '/post.json') return res.writeHead(404).end();
    const pageNo = Number(url.searchParams.get('page') ?? 1);
    const body = pageNo > 1
      ? {
          posts: [{
            id: damagedIds[url.searchParams.get('tags')],
            md5: 'page-two-damaged',
            file_url: 'https://y.example.test/9421.jpg',
            width: 800,
            height: 600,
          }],
          tags: {},
        }
      : posts;
    return res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
  });
  const port = await listenFree(server);
  t.after(() => new Promise((resolve) => {
    server.close(resolve);
    server.closeAllConnections();
  }));

  const client = createMoebooruClient({ origin: `http://127.0.0.1:${port}` });
  const fetcher = createRecordFetcher({
    clients: () => client,
    pool: { run: async () => { throw new Error('Y 目录不经端口池'); } },
  });

  for (const tag of Object.keys(damagedIds)) {
    const raw = await client.fetchPosts({ tags: tag, fullCatalog: true });
    assert.equal(raw.ok, false, `${tag}: 非作品 ID 的目录页不可信`);
    assert.equal(raw.works.length, 0, `${tag}: 损坏页不得带出作品`);

    await assert.rejects(
      () => fetcher.fetchAccountRecords('Y', tag, undefined),
      /posts_failed:read_failed/,
      `${tag}: 非作品 ID 不得成为目录记录`,
    );

    const crawl = setupCrawl(t);
    const accounts = [{ platform: 'Y', accountUid: tag }];
    const engine = createTestEngine(crawl, {
      accountsOf: () => accounts,
      fetchRecords: () => fetcher.fetchAccountRecords('Y', tag, undefined),
    });
    const round = crawl.rounds.ensureStartupRound();
    const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
    await engine.executeTask(task);

    assert.equal(crawl.repository.getTask(task.id).status, 'failed_retryable', `${tag}: 非作品 ID 的目录不可完成`);
    const y = yRowOf(crawl, task.id, accounts);
    assert.equal(y.done, 'unfinished', `${tag}: 损坏目录不得报遍历结束`);
    assert.equal(y.checked, null, `${tag}: 未完成遍历时没有本轮检查数`);
    assert.equal(y.cursor, null, `${tag}: 非作品 ID 不得成为 Y 游标`);
    assert.equal(
      crawl.db.prepare('SELECT count(*) AS n FROM work_source').get().n,
      0,
      `${tag}: 非作品 ID 不得写入作品库`,
    );
  }
});
