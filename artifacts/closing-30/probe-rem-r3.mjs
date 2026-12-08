// review-r3 §回环复现命令 的可执行副本：同一次执行复现 F-01（后续页损坏条目）与 F-11（跨页标签分类）。
// 期望（修复后）：wrapped/emptyShort 的 saved 分类各页归属正确；malformed.run 为 failed_retryable/unfinished/null。
import http from 'node:http';
import { once } from 'node:events';
import { createMoebooruClient } from '../../src/server/platform/adapters/yandere.js';
import { createRecordFetcher } from '../../src/server/platform/works/record-fetcher.js';
import { setupCrawl, createTestEngine } from '../../tests/unit/crawl/_crawl-fixture.js';
import { createVisitAdmission } from '../../src/server/platform/works/metadata.js';
import { createTaskView } from '../../src/server/crawl/task-view.js';
import { createCounters } from '../../src/server/crawl/counters.js';
import { createSettlement } from '../../src/server/crawl/settlement.js';
import { createVersions } from '../../src/server/platform/works/versions.js';

const pageOne = Array.from({ length: 20 }, (_, index) => ({
  id: 9001 + index, md5: 'page-one-' + index, width: 800, height: 600,
  file_url: 'https://example.test/y/' + (9001 + index) + '.jpg', tags: 'audit_artist first_character',
}));
const pageTwo = [{ id: 9021, md5: 'page-two-0', width: 800, height: 600, file_url: 'https://example.test/y/9021.jpg', tags: 'audit_artist second_copyright' }];
const firstBody = { posts: pageOne, tags: { audit_artist: 'artist', first_character: 'character' } };
const secondBody = { posts: pageTwo, tags: { audit_artist: 'artist', second_copyright: 'copyright' } };
const requests = [];
const server = http.createServer((req, res) => {
  const q = new URL(req.url, 'http://127.0.0.1').searchParams;
  const page = Number(q.get('page') ?? 1);
  const tag = q.get('tags');
  requests.push({ tag, page });
  const body = page === 1 ? firstBody
    : tag === 'bad-short' ? { posts: [null], tags: {} }
      : tag === 'empty-short' ? { posts: [], tags: {} }
        : secondBody;
  res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(body));
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const client = createMoebooruClient({ origin: 'http://127.0.0.1:' + server.address().port });
const fetcher = createRecordFetcher({ clients: () => client });
async function run(accountUid) {
  const accounts = [{ platform: 'Y', accountUid }];
  const crawl = setupCrawl();
  try {
    const fetchRecords = () => fetcher.fetchAccountRecords('Y', accountUid, undefined);
    const engine = createTestEngine({
      ...crawl, admission: createVisitAdmission(crawl.db, { now: crawl.clock }),
    }, { accountsOf: () => accounts, fetchRecords });
    const round = crawl.rounds.ensureStartupRound();
    const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
    await engine.executeTask(task);
    const counters = createCounters({
      repository: crawl.repository,
      settlement: createSettlement({ repository: crawl.repository, listVersions: createVersions(crawl.db).listByWork }),
    });
    const view = createTaskView({ db: crawl.db, repository: crawl.repository, counters, artistName: () => 'Audit', clock: crawl.clock, accountsOf: () => accounts });
    const saved = crawl.db.prepare('SELECT m.tags_json FROM work_source s JOIN work_meta m ON m.work_id=s.work_id WHERE s.source_pid=?').get('9001');
    const y = view.taskDetail(task.id).sourceProgress.find((row) => row.key === 'Y');
    return {
      status: crawl.repository.getTask(task.id).status,
      done: y.done,
      checked: y.checked,
      saved: saved ? JSON.parse(saved.tags_json) : null,
    };
  } finally { crawl.db.close(); }
}
try {
  const single = await client.fetchPosts({ tags: 'wrapped' });
  const records = await fetcher.fetchAccountRecords('Y', 'wrapped', undefined);
  const malformed = await client.fetchPosts({ tags: 'bad-short', fullCatalog: true });
  const success = await run('wrapped');
  const empty = await run('empty-short');
  const bad = await run('bad-short');
  console.log(JSON.stringify({
    single: single.works[0].tagTypes, recordFirst: records[0].tagTypes, recordLast: records.at(-1).tagTypes,
    wrapped: success, emptyShort: empty, malformed: { adapterOK: malformed.ok, invalidPost: malformed.invalidPost, workCount: malformed.works.length, run: bad }, requests,
  }, null, 2));
} finally {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
}
