import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { createMoebooruClient } from '../../../src/server/platform/adapters/yandere.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createMetadata } from '../../../src/server/platform/works/metadata.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { createCrawlEngineWiring } from '../../../src/server/wiring/crawl-engine.js';
import { setupCrawl } from '../crawl/_crawl-fixture.js';
import { createSurfaceScan } from '../../helper/b11-surface-scan.mjs';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const scan = createSurfaceScan(ROOT);
const WORK_TITLE = /(?:^|[_.'"`\s])(?:work|post|image|artwork|作品|图片)[_.'"`\s-]*(?:title|标题)|(?:title|标题)[_.'"`\s-]*(?:work|post|image|artwork|作品|图片)/i;

test('B11-seq1039 作品面无标题字段与标题页面，标签经真实抓取链同步落库', async (t) => {
  const card = scan.read('src/web/waterfall/WaterfallCard.vue');
  assert.equal(WORK_TITLE.test(card), false, '瀑布流卡片不得出现作品标题字段/文案');
  assert.match(card, /data-testid="card-source"/);
  assert.match(card, /data-testid="card-status"/);

  const toolbar = scan.read('src/web/waterfall/PreviewToolbar.vue');
  assert.equal(WORK_TITLE.test(toolbar), false, '预览工具条不得出现作品标题');
  assert.match(toolbar, /data-testid="preview-tags"/);

  for (const route of scan.routePaths()) {
    assert.equal(WORK_TITLE.test(route.path), false, `不得注册作品标题路由：${route.path}`);
  }
  for (const file of scan.webFiles()) {
    const text = scan.read(file);
    for (const match of text.matchAll(/data-testid=["']([^"']+)["']/g)) {
      assert.equal(WORK_TITLE.test(match[1]), false, `${file} 不得有作品标题控件：${match[1]}`);
    }
  }

  const metadataSource = scan.read('src/server/platform/works/metadata.js');
  assert.match(metadataSource, /tags_json/);
  assert.match(metadataSource, /applyTagsFromVisit/);
  assert.equal(/\btitle\b/.test(metadataSource), false, '元数据域不得承载标题同步');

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
  const sql = 'SELECT work_id FROM work_source WHERE source = ? AND source_pid = ?';
  const first = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' }).task;
  await app.engine.executeTask(first);
  const workId = crawl.db.prepare(sql).get('Y', '412').work_id;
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
  assert.deepEqual(observed.works[0].tags, ['after'], '适配器把站点标签解析为真实数组');
  assert.deepEqual(metadata.tagFactsOf(workId).tags, ['after'], '再次抓取把标签同步到 work_meta');
  assert.equal(crawl.db.prepare('SELECT meta_source FROM work_meta WHERE work_id = ?').get(workId).meta_source, 'Y');
  assert.equal(crawl.repository.getTask(second.id).status, 'done');
  assert.equal(crawl.db.prepare('SELECT COUNT(*) AS n FROM work_meta WHERE work_id = ?').get(workId).n, 1);
});
