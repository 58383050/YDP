import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { createMoebooruClient } from '../../../src/server/platform/adapters/yandere.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createMetadata } from '../../../src/server/platform/works/metadata.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { createCrawlEngineWiring } from '../../../src/server/wiring/crawl-engine.js';
import { setupCrawl } from '../crawl/_crawl-fixture.js';
import { createSurfaceScan } from '../../helper/b11-surface-scan.mjs';
import { migrate } from '../../../src/server/db.js';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const scan = createSurfaceScan(ROOT);

test('B11-seq1080 真库无标题列/标题同步，标签与真实元数据正常更新', async (t) => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  migrate(db);

  const objects = db.prepare("SELECT name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%'").all();
  for (const item of objects) {
    assert.equal(/\btitle\b|标题/.test(item.name), false, `数据库对象名不得含标题：${item.name}`);
    assert.equal(/\btitle\b|标题/.test(item.sql ?? ''), false, `库定义不得含标题列：${item.name}`);
  }
  const metaColumns = db.prepare('PRAGMA table_info(work_meta)').all().map((row) => row.name);
  assert.deepEqual(metaColumns, ['work_id', 'tags_json', 'meta_source', 'updated_at']);

  const adapterFiles = scan.sourceFiles('src/server/platform/adapters');
  const adapterText = adapterFiles.map((file) => scan.read(file)).join('\n');
  assert.equal(/\btitle\b/.test(adapterText), false, '适配器不得抽取/同步标题');
  assert.match(adapterText, /tags/);

  const card = scan.read('src/web/waterfall/WaterfallCard.vue');
  assert.deepEqual(card.match(/:?\btitle\s*=\s*['"][^'"]*['"]/gi), [':title="card.displaySource"'], '卡片不得以作品标题作为 tooltip');
  assert.match(card, /data-testid="card-source"/);

  let upstreamTags = 'before';
  const upstream = http.createServer((req, res) => {
    assert.match(req.url ?? '', /\/post\.json\?/);
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify([{
      id: 412,
      md5: 'mock-digest-412',
      width: 800,
      height: 600,
      tags: upstreamTags,
    }]));
  });
  upstream.listen(0, '127.0.0.1');
  await once(upstream, 'listening');
  t.after(() => upstream.closeAllConnections());
  t.after(() => new Promise((resolve, reject) => upstream.close((err) => err ? reject(err) : resolve())));

  const crawl = setupCrawl(t);
  const client = createMoebooruClient({ origin: `http://127.0.0.1:${upstream.address().port}` });
  const recordFetcher = createRecordFetcher({ clients: () => client });
  const app = createCrawlEngineWiring({
    db: crawl.db,
    crawlRepo: crawl.repository,
    crawlRounds: crawl.rounds,
    crawlScheduler: crawl.scheduler,
    crawlQueue: crawl.queue,
    clock: crawl.clock,
    accountRecordsOf: (...args) => recordFetcher.fetchAccountRecords(...args),
    accountsOf: () => [{ platform: 'Y', accountUid: 'linked-artist-a' }],
    authorizationOf: () => null,
  });
  const round = crawl.rounds.ensureStartupRound();
  const first = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' }).task;
  await app.engine.executeTask(first);
  const workId = crawl.db.prepare(
    'SELECT work_id FROM work_source WHERE source = ? AND source_pid = ?',
  ).get('Y', '412').work_id;
  crawl.admission.admitSourceRecord({
    source: 'Y', sourcePid: '412', contentKey: 'mock-digest-412', resolution: '800x600',
  }, { now: crawl.clock() });
  const metadata = createMetadata(crawl.db, { priority: createPriorityResolver(crawl.db) });
  const readTags = () => crawl.db.prepare('SELECT tags_json FROM work_meta WHERE work_id = ?').get(workId)?.tags_json ?? null;

  upstreamTags = 'after';
  const observed = await client.fetchPosts({});
  assert.equal(metadata.applyTagsFromVisit({ workId, source: 'Y', tags: observed.works[0].tags }).applied, true);
  const second = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' }).task;
  await app.engine.executeTask(second);
  assert.deepEqual(observed.works[0].tags, ['after'], '适配器解析站点标签，不抽标题');
  assert.deepEqual(metadata.tagFactsOf(workId).tags, ['after'], '标签实际写入 work_meta');
  assert.equal(crawl.db.prepare('SELECT meta_source FROM work_meta WHERE work_id = ?').get(workId).meta_source, 'Y');
  assert.equal(crawl.repository.getTask(second.id).status, 'done');
  assert.equal(crawl.db.prepare('SELECT COUNT(*) AS n FROM work_meta WHERE work_id = ?').get(workId).n, 1);
});
