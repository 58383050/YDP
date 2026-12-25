// 通用契约测试：新站入流计数与过滤口径统一、页码恢复参数、快路径 ack 受理。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createWaterfallEnv } from './_waterfall-fixture.js';
import { createHandler } from '../../../src/server/http.js';
import { createWaterfallRoutes } from '../../../src/server/waterfall/routes.js';
import { createPanelRoutes } from '../../../src/server/artist-panel/routes.js';
import { createArtistNewSiteRead } from '../../../src/server/waterfall/new-site-ack.js';
import { createReveal } from '../../../src/server/waterfall/reveal.js';
import { isFastApiRequest } from '../../../src/server/wiring/fast-shell.js';
import { listenFree } from '../_listen.js';

async function serveHttp(t, env, { publishPanel = () => {} } = {}) {
  const routes = [
    ...createWaterfallRoutes({
      domain: env.domain,
      reveal: createReveal({ libraryRoot: () => env.libraryRepo.getConfig().libraryRoot }),
      publishPanel,
    }),
    ...createPanelRoutes({
      repo: env.identityRepo,
      readNewSite: () => createArtistNewSiteRead(env.db),
    }),
  ];
  const server = createServer(createHandler({ routes }));
  const port = await listenFree(server);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  return async (method, urlPath, body) => {
    const res = await fetch(`http://127.0.0.1:${port}${urlPath}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, body: await res.json() };
  };
}

test('新站口径统一: 老站已发布作品被新站重复抓到时不计入横幅数量，计数与 newSiteOnly 瀑布流严格一致', async (t) => {
  const env = createWaterfallEnv(t, { now: 1700000000000 });
  const artistId = env.seed.artist({ selected: true });
  const oldRound = env.seed.round();
  const newRound = env.seed.round();

  // 3 张老站 P 先发布（含历史无 released_at 情形），随后新站 D 重复入流 initial_site=1
  const dupWorkIds = [];
  for (let i = 0; i < 3; i += 1) {
    const workId = env.seed.work({ source: 'P', sourcePid: String(1000 + i), postedAt: 1700000000100 + i });
    env.db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (?, 'D', ?, 'available', ?)")
      .run(workId, String(2000 + i), 1700000000100 + i);
    env.seed.release({ roundId: oldRound.id, artistId, source: 'P', workId });
    const dupRow = env.crawlRepo.recordWork({
      roundId: newRound.id, source: 'D', workId, artistId,
      releaseState: 'candidate', now: 1700000005000, initialSite: true,
    });
    env.crawlRepo.setWorkReleaseState(dupRow.id, 'released', 1700000005000);
    dupWorkIds.push(workId);
  }

  // 2 张真正由新站 D 首次引入的新作品
  const freshWorkIds = [];
  for (let i = 0; i < 2; i += 1) {
    const workId = env.seed.work({ source: 'D', sourcePid: String(3000 + i), postedAt: 1700000000200 + i });
    const row = env.crawlRepo.recordWork({
      roundId: newRound.id, source: 'D', workId, artistId,
      releaseState: 'candidate', now: 1700000006000, initialSite: true,
    });
    env.crawlRepo.setWorkReleaseState(row.id, 'released', 1700000006000);
    freshWorkIds.push(workId);
  }

  // 另一位画师：全部新站行都是老站已有作品，横幅应完全归零（无新站提醒）
  const dupOnlyArtist = env.seed.artist({ selected: false });
  const dupOnlyWork = env.seed.work({ source: 'P', sourcePid: '9001', postedAt: 1700000000300 });
  env.seed.release({ roundId: oldRound.id, artistId: dupOnlyArtist, source: 'P', workId: dupOnlyWork });
  const dupOnlyRow = env.crawlRepo.recordWork({
    roundId: newRound.id, source: 'D', workId: dupOnlyWork, artistId: dupOnlyArtist,
    releaseState: 'candidate', now: 1700000007000, initialSite: true,
  });
  env.crawlRepo.setWorkReleaseState(dupOnlyRow.id, 'released', 1700000007000);

  const request = await serveHttp(t, env);

  const panel = await request('GET', '/api/artist-panel');
  assert.equal(panel.status, 200);
  const rowMain = panel.body.artists.find((a) => a.artistId === artistId);
  const rowDupOnly = panel.body.artists.find((a) => a.artistId === dupOnlyArtist);

  assert.deepEqual(rowMain.newSiteWorks, {
    count: 2,
    maxReleasedAt: 1700000006000,
    sources: ['D'],
  }, '面板计数必须只算新站首次引入的 2 张作品，排除老站已发布的 3 张');
  assert.equal(rowDupOnly.newSiteWorks, undefined, '全部为老站重复作品时不应产生新站提醒');

  const wf = await request('GET', `/api/waterfall?artistId=${artistId}&strict=lenient&newSiteOnly=1`);
  assert.equal(wf.status, 200);
  assert.equal(wf.body.items.length, 2);
  assert.deepEqual(wf.body.items.map((c) => c.workId).sort((a, b) => a - b), freshWorkIds.sort((a, b) => a - b));
  assert.equal(wf.body.newSiteWatermark, 1700000006000);

  const wfDupOnly = await request('GET', `/api/waterfall?artistId=${dupOnlyArtist}&strict=lenient&newSiteOnly=1`);
  assert.equal(wfDupOnly.status, 200);
  assert.deepEqual(wfDupOnly.body.items, []);
  assert.equal(wfDupOnly.body.newSiteWatermark, null);
});

test('瀑布流页码恢复契约: GET /api/waterfall?page=N 直接返回目标页并做上界夹取与非法值拒绝', async (t) => {
  const env = createWaterfallEnv(t, { now: 1700000000000 });
  const artistId = env.seed.artist({ selected: true });
  const round = env.seed.round();
  for (let i = 0; i < 85; i += 1) {
    const workId = env.seed.work({ source: 'Y', sourcePid: String(5000 + i), postedAt: 1700000000000 + i * 10 });
    env.seed.release({ roundId: round.id, artistId, source: 'Y', workId });
  }
  const request = await serveHttp(t, env);

  const page2 = await request('GET', `/api/waterfall?artistId=${artistId}&strict=lenient&page=2`);
  assert.equal(page2.status, 200);
  assert.equal(page2.body.page, 2);
  assert.equal(page2.body.pageCount, 3);
  assert.equal(page2.body.items.length, 40);

  const clamped = await request('GET', `/api/waterfall?artistId=${artistId}&strict=lenient&page=99`);
  assert.equal(clamped.status, 200);
  assert.equal(clamped.body.page, 3);
  assert.equal(clamped.body.items.length, 5);

  const badZero = await request('GET', `/api/waterfall?artistId=${artistId}&page=0`);
  assert.equal(badZero.status, 400);
  const badNan = await request('GET', `/api/waterfall?artistId=${artistId}&page=abc`);
  assert.equal(badNan.status, 400);
});

test('新站 ack 纳入首屏快路径并经 HTTP 静默推进水位', async (t) => {
  assert.equal(isFastApiRequest('POST', '/api/waterfall/new-site/ack'), true);

  const env = createWaterfallEnv(t, { now: 1700000000000 });
  const artistId = env.seed.artist({ selected: true });
  const round = env.seed.round();
  const workId = env.seed.work({ source: 'D', sourcePid: '7001', postedAt: 1700000000500 });
  const row = env.crawlRepo.recordWork({
    roundId: round.id, source: 'D', workId, artistId,
    releaseState: 'candidate', now: 1700000008000, initialSite: true,
  });
  env.crawlRepo.setWorkReleaseState(row.id, 'released', 1700000008000);

  const published = [];
  const request = await serveHttp(t, env, { publishPanel: (d) => published.push(d) });

  const ack = await request('POST', '/api/waterfall/new-site/ack', {
    artistIds: [artistId],
    upToReleasedAt: 1700000008000,
  });
  assert.equal(ack.status, 200);
  assert.equal(ack.body.ok, true);
  assert.equal(published.length, 1);

  const panel = await request('GET', '/api/artist-panel');
  assert.equal(panel.body.artists.find((a) => a.artistId === artistId).newSiteWorks, undefined);
});
