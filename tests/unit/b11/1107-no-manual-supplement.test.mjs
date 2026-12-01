import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { createHandler } from '../../../src/server/http.js';
import { createCrawlRoutes } from '../../../src/server/crawl/routes.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createRescanQueue } from '../../../src/server/crawl/queue.js';
import { listenFree } from '../../integration/_listen.js';
import { migrate } from '../../../src/server/db.js';
import { createSurfaceScan } from '../../helper/b11-surface-scan.mjs';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const scan = createSurfaceScan(ROOT);

test('B11-seq1107 无单画师补源按钮/手动排队，保留自动补充与可用的历史全量重扫', async (t) => {
  const supplementRoutes = scan.pathHits('(supplement|u-supp-start)');
  assert.deepEqual(supplementRoutes, [], '不得注册人工 supplement-crawl 路由');

  const webText = scan.webFiles().map((file) => scan.read(file)).join('\n');
  assert.equal(/u-supp-start|检查此画师的补充源|supplementCrawl/i.test(webText), false, '不得有单画师补源入口');
  const artistRow = scan.read('src/web/artist-panel/ArtistRow.vue');
  assert.match(artistRow, /其他来源/);
  assert.match(artistRow, /来源管理/);

  const serverText = scan.sourceFiles('src/server').map((file) => scan.read(file)).join('\n');
  assert.equal(/autoConfirm|auto[-_ ]?confirm/i.test(serverText), false, '不得自动确认画师身份');
  const identity = scan.read('src/server/identity/routes.js');
  assert.match(identity, /path: '\/api\/binding-candidates\/:id\/confirm'/);
  assert.match(identity, /path: '\/api\/binding-candidates\/:id\/deny'/);

  const crawl = scan.read('src/server/crawl/routes.js');
  const rescanRoute = /path:\s*'\/api\/crawl\/rescan'[\s\S]{0,160}?method:\s*'POST'|method:\s*'POST'[\s\S]{0,160}?path:\s*'\/api\/crawl\/rescan'/;
  assert.match(crawl, rescanRoute, '历史全量重扫的 POST 路由仍声明');
  const startup = scan.read('src/server/crawl/startup.js');
  assert.match(startup, /scheduler\.recover\(\)/);
  assert.match(startup, /queue\.recover\(\)/);

  const db = new DatabaseSync(':memory:');
  migrate(db);
  t.after(() => db.close());
  const repository = createCrawlRepository(db);
  const queue = createRescanQueue({ repository, clock: () => 1700000000001 });
  const routes = createCrawlRoutes({ queue, isManaged: (artistId) => artistId === 7 });
  const server = http.createServer(createHandler({ routes, staticRoot: null }));
  const port = await listenFree(server);
  t.after(() => server.closeAllConnections());
  t.after(() => new Promise((resolve, reject) => server.close((err) => err ? reject(err) : resolve())));
  const base = `http://127.0.0.1:${port}`;
  const queued = await fetch(`${base}/api/crawl/rescan`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ artistId: 7 }),
  });
  assert.equal(queued.status, 200, '用户可经 POST 入口触发历史全量重扫');
  const payload = await queued.json();
  assert.equal(payload.queued, true);
  assert.equal(repository.getRescan(payload.entryId).status, 'queued', '重扫请求进入唯一队列');
  const denied = await fetch(`${base}/api/crawl/rescan`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ artistId: 999 }),
  });
  assert.equal(denied.status, 400, '范围仍限已管理画师');
  const cancelled = await fetch(`${base}/api/crawl/rescan/cancel`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ entryId: payload.entryId }),
  });
  assert.equal(cancelled.status, 404, '历史重扫没有取消排队旁路');

  const shellRoutes = scan.read('src/web/shell/routes.js');
  assert.equal(/source[-_ ]?progress|source-progress/.test(shellRoutes), false, '不恢复独立来源进度页路由');
  const tabs = scan.read('src/web/dashboard/labels.js');
  assert.match(tabs, /TABS/);
  assert.equal(/data-testid=["'][^"']*source-progress/.test(tabs), false, '不恢复独立来源进度页面板');
  const sidebar = scan.read('src/web/shell/NotificationSidebar.vue');
  assert.match(sidebar, /NotificationUnit/);
});
