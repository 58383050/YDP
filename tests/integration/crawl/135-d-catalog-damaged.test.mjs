// 135（G-CAND-142）：D 的整账号目录与 Y 同一完成判据——完成状态与游标必须有可信的作品 ID 依据。
// 后续页 200 + 数组外壳但条目 id 不是正整数时，不得写库，也不得把该短页写成遍历结束。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { setupCrawl, createTestEngine } from '../../unit/crawl/_crawl-fixture.js';
import { createSettlement } from '../../../src/server/crawl/settlement.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';
import { createCounters } from '../../../src/server/crawl/counters.js';
import { createTaskView } from '../../../src/server/crawl/task-view.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createDanbooruClient } from '../../../src/server/platform/adapters/danbooru.js';
import { listenFree } from '../_listen.js';

function dRowOf(crawl, taskId, accounts) {
  const counters = createCounters({
    repository: crawl.repository,
    settlement: createSettlement({
      repository: crawl.repository,
      listVersions: createVersions(crawl.db).listByWork,
    }),
  });
  const view = createTaskView({
    db: crawl.db,
    repository: crawl.repository,
    counters,
    artistName: () => 'Artist',
    clock: crawl.clock,
    accountsOf: () => accounts,
  });
  return view.taskDetail(taskId).sourceProgress.find((row) => row.key === 'D');
}

test('135 D 目录条目 id 不是正整数：非作品 ID 不得写入库，损坏页不得报遍历结束', async (t) => {
  const posts = Array.from({ length: 20 }, (_, index) => ({
    id: 9501 + index,
    md5: `md5d-${index}`,
    file_url: `https://d.example.test/${9501 + index}.jpg`,
  }));
  const damagedIds = {
    boolean: true,
    array: [9521],
    string: '9521',
    fraction: 9521.5,
    missing: undefined,
  };
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname !== '/posts.json') return res.writeHead(404).end();
    const body = url.searchParams.get('page') == null
      ? posts
      : [{
          id: damagedIds[url.searchParams.get('tags')],
          md5: 'page-two-damaged',
          file_url: 'https://d.example.test/9521.jpg',
        }];
    return res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
  });
  const port = await listenFree(server);
  t.after(() => new Promise((resolve) => {
    server.close(resolve);
    server.closeAllConnections();
  }));

  const client = createDanbooruClient({ origin: `http://127.0.0.1:${port}` });
  const fetcher = createRecordFetcher({ clients: () => client });

  for (const tag of Object.keys(damagedIds)) {
    const raw = await client.fetchPosts({ tags: tag, fullCatalog: true });
    assert.equal(raw.ok, false, `${tag}: 非作品 ID 的目录页不可信`);
    assert.equal(raw.works.length, 0, `${tag}: 损坏页不得带出作品`);

    await assert.rejects(
      () => fetcher.fetchAccountRecords('D', tag, undefined),
      /posts_failed:read_failed/,
      `${tag}: 非作品 ID 不得成为目录记录`,
    );

    const crawl = setupCrawl(t);
    const accounts = [{ platform: 'D', accountUid: tag }];
    const engine = createTestEngine(crawl, {
      accountsOf: () => accounts,
      fetchRecords: () => fetcher.fetchAccountRecords('D', tag, undefined),
    });
    const round = crawl.rounds.ensureStartupRound();
    const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
    await engine.executeTask(task);

    assert.equal(crawl.repository.getTask(task.id).status, 'failed_retryable', `${tag}: 非作品 ID 的目录不可完成`);
    const d = dRowOf(crawl, task.id, accounts);
    assert.equal(d.done, 'unfinished', `${tag}: 损坏目录不得报遍历结束`);
    assert.equal(d.checked, null, `${tag}: 未完成遍历时没有本轮检查数`);
    assert.equal(
      crawl.db.prepare('SELECT count(*) AS n FROM work_source').get().n,
      0,
      `${tag}: 非作品 ID 不得写入作品库`,
    );
  }
});
