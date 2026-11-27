// 708：原始高清仅在用户明确点击时正式保存；浏览瀑布流不产生下载任务。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createHandler } from '../../../src/server/http.js';
import { createDownloadRoutes } from '../../../src/server/download/routes.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createWaterfallRoutes } from '../../../src/server/waterfall/routes.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { createAdmission } from '../../../src/server/platform/works/admission.js';
import { listenFree } from '../../integration/_listen.js';
import { downloadFixture } from './_fixture.js';

test('708 浏览瀑布流不产生下载任务，显式点击单卡入口只建立被点那一条', async (t) => {
  const f = downloadFixture(t, {
    resolveCard: async (card) => {
      if (card.workId !== 144510338) return null;
      return {
        artistId: 1,
        artistName: '画师甲',
        sourcePid: '144510338',
        url: 'https://i.pximg.net/img-original/img/2024/01/01/00/00/00/144510338_p0.jpg',
      };
    },
  });
  f.db.prepare("INSERT OR IGNORE INTO artist(id,status) VALUES (1,'confirmed')").run();
  f.db.prepare("INSERT INTO artist_name (artist_id,name,kind,source) VALUES (1,'画师甲','current','manual')").run();
  const identityRepo = createIdentityRepository(f.db);
  identityRepo.setSelection(1, true);
  const crawlRepo = createCrawlRepository(f.db);
  const admit = createAdmission(f.db).admitSourceRecord;
  const w1 = admit({ source: 'P', sourcePid: '144510338', pages: [{ resolution: '1800x800' }] }, { now: 1 });
  const w2 = admit({ source: 'P', sourcePid: '144510339', pages: [{ resolution: '1800x800' }] }, { now: 2 });
  const round = crawlRepo.createRound({ batchId: 'b06-708', kind: 'incremental', startedAt: 3 });
  for (const workId of [w1.workId, w2.workId]) {
    const row = crawlRepo.recordWork({ roundId: round.id, source: 'P', workId, artistId: 1, releaseState: 'candidate', now: 3 });
    crawlRepo.setWorkReleaseState(row.id, 'released');
  }
  const waterfall = createWaterfallDomain({
    db: f.db,
    identityRepo,
    crawlRepo,
    libraryRepo: f.libraryRepo,
    adapterRegistry: createAdapterRegistry(f.db),
  });
  const server = http.createServer(
    createHandler({
      routes: [
        ...createWaterfallRoutes({ domain: waterfall }),
        ...createDownloadRoutes({ service: f.service }),
      ],
      staticRoot: null,
    }),
  );
  const port = await listenFree(server);
  t.after(() => server.close());
  const base = `http://127.0.0.1:${port}`;

  const browse = await fetch(`${base}/api/waterfall`);
  assert.equal(browse.status, 200);
  const viewBody = await browse.json();
  assert.equal(viewBody.items.length, 2, '浏览瀑布流返回两张已发布卡片');
  assert.equal(f.repo.listTasks().length, 0, '浏览瀑布流不落下载任务');
  assert.deepEqual(f.service.panel().running, []);

  const missing = await fetch(`${base}/api/download/request`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ workId: 999999, pageKey: 'p0', tier: 'hd', angle: 0 }),
  });
  assert.equal(missing.status, 400);
  assert.equal((await missing.json()).error, 'card_source_unavailable');
  assert.equal(f.repo.listTasks().length, 0);

  const clicked = await fetch(`${base}/api/download/request`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ workId: 144510338, pageKey: 'p0', tier: 'hd', angle: 0 }),
  });
  assert.equal(clicked.status, 200);
  const clickedBody = await clicked.json();
  assert.equal(clickedBody.created, true);
  assert.equal(f.repo.listTasks().length, 1);
  assert.equal(f.repo.listTasks()[0].work_id, 144510338);
});
