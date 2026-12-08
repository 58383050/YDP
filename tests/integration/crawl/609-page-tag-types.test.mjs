// 604（GM-209）/ 609（GM-309）：正常抓取再访问时，分页目录每一页的标签分类只归属该页作品。
// 真回环 HTTP（page=1,2）+ 真 Y 适配器 + 真记录获取器 + 真 engine + 真 visit admission → work_meta。
// 反例：末页分类表覆盖全部作品（上页分类丢失）；合法空末页把上页分类清成 {}。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { setupCrawl, createTestEngine } from '../../unit/crawl/_crawl-fixture.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createMoebooruClient } from '../../../src/server/platform/adapters/yandere.js';
import { createVisitAdmission } from '../../../src/server/platform/works/metadata.js';
import { listenFree } from '../_listen.js';

const firstBody = {
  posts: Array.from({ length: 20 }, (_, index) => ({
    id: 9001 + index,
    md5: `page-one-${index}`,
    width: 800,
    height: 600,
    file_url: `https://example.test/y/${9001 + index}.jpg`,
    tags: 'audit_artist first_character',
  })),
  tags: { audit_artist: 'artist', first_character: 'character' },
};
const secondBody = {
  posts: [{
    id: 9021,
    md5: 'page-two-0',
    width: 800,
    height: 600,
    file_url: 'https://example.test/y/9021.jpg',
    tags: 'audit_artist second_copyright',
  }],
  tags: { audit_artist: 'artist', second_copyright: 'copyright' },
};

async function startCatalog(t) {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname !== '/post.json') return res.writeHead(404).end();
    const page = Number(url.searchParams.get('page') ?? 1);
    const body = page === 1
      ? firstBody
      : url.searchParams.get('tags') === 'empty-second' ? { posts: [], tags: {} } : secondBody;
    return res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
  });
  const port = await listenFree(server);
  t.after(() => new Promise((resolve) => {
    server.close(resolve);
    server.closeAllConnections();
  }));
  return createMoebooruClient({ origin: `http://127.0.0.1:${port}` });
}

async function runVisit(t, client, accountUid) {
  const crawl = setupCrawl(t);
  const accounts = [{ platform: 'Y', accountUid }];
  const fetcher = createRecordFetcher({ clients: () => client });
  const engine = createTestEngine({
    ...crawl,
    admission: createVisitAdmission(crawl.db, { now: crawl.clock }),
  }, {
    accountsOf: () => accounts,
    fetchRecords: () => fetcher.fetchAccountRecords('Y', accountUid, undefined),
  });
  const round = crawl.rounds.ensureStartupRound();
  const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  await engine.executeTask(task);
  const metaOf = (pid) => JSON.parse(crawl.db.prepare(
    'SELECT m.tags_json FROM work_source s JOIN work_meta m ON m.work_id = s.work_id WHERE s.source_pid = ?',
  ).get(pid).tags_json);
  return { crawl, task, metaOf };
}

test('609/604 分页目录逐页标签分类：上页作品的分类不被后续页覆盖', async (t) => {
  const client = await startCatalog(t);
  const records = await createRecordFetcher({ clients: () => client })
    .fetchAccountRecords('Y', 'two-pages', undefined);
  assert.equal(records.length, 21, '两页目录全部取回');
  assert.deepEqual(records[0].tagTypes, { audit_artist: 'artist', first_character: 'character' });
  assert.deepEqual(records.at(-1).tagTypes, { audit_artist: 'artist', second_copyright: 'copyright' });

  const { crawl, task, metaOf } = await runVisit(t, client, 'two-pages');
  assert.equal(crawl.repository.getTask(task.id).status, 'done');
  assert.deepEqual(metaOf('9001'), {
    tags: ['audit_artist', 'first_character'],
    types: { audit_artist: 'artist', first_character: 'character' },
  }, '第 1 页作品保留本页分类');
  assert.deepEqual(metaOf('9021'), {
    tags: ['audit_artist', 'second_copyright'],
    types: { audit_artist: 'artist', second_copyright: 'copyright' },
  }, '第 2 页作品按本页分类入库');
});

test('609/604 合法空末页：上一页作品的分类保留，不被空页分类表清空', async (t) => {
  const client = await startCatalog(t);
  const { crawl, task, metaOf } = await runVisit(t, client, 'empty-second');
  assert.equal(crawl.repository.getTask(task.id).status, 'done');
  assert.deepEqual(metaOf('9001'), {
    tags: ['audit_artist', 'first_character'],
    types: { audit_artist: 'artist', first_character: 'character' },
  }, '空末页的 {} 分类表不得覆盖上页作品');
  assert.equal(crawl.db.prepare('SELECT count(*) AS n FROM work').get().n, 20);
});
