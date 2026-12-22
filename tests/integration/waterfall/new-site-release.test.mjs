import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from './_waterfall-fixture.js';
import { setupCrawl } from '../../unit/crawl/_crawl-fixture.js';
import { createEngine } from '../../../src/server/crawl/engine.js';
import { createGates } from '../../../src/server/crawl/gates.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createDpyRepository } from '../../../src/server/dpy/repository.js';
import { createDpyComputation } from '../../../src/server/dpy/computation.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createWaterfallRoutes } from '../../../src/server/waterfall/routes.js';
import { createReveal } from '../../../src/server/waterfall/reveal.js';
import { listArtistPanel } from '../../../src/server/artist-panel/query.js';
import { createArtistNewSiteRead } from '../../../src/server/waterfall/new-site-ack.js';
import { MANAGED_TABLES } from '../../../src/server/backup/format.js';
import { importTables } from '../../../src/server/import/tables.js';

function makeRecord(source, pid, postedAt = 1700000000000 + Number(pid)) {
  return {
    source,
    sourcePid: String(pid),
    contentKey: `ck-${source}-${pid}`,
    originUrl: `https://example.test/${source}/${pid}`,
    resolution: '1600x1200',
    postedAt,
  };
}

test('新站图判定: 已有旧站/旧图画师新增站点标 initial_site=1；新画师首抓(含双站)与常规增量均为 0', async (t) => {
  let now = 10000;
  const crawl = setupCrawl(t, { clock: () => now });
  const identity = createIdentityRepository(crawl.db);
  const events = [];

  // 1) 已有旧站(Y, first_full_done=1)的画师新增站点 TWITTER(first_full_done=0)
  const existingArtist = identity.createArtist({ status: 'confirmed' });
  const oldAccId = identity.addAccount({ artistId: existingArtist, platform: 'Y', accountUid: 'y-old' });
  crawl.repository.setAccountFirstFullDone(oldAccId, true);
  identity.addAccount({ artistId: existingArtist, platform: 'TWITTER', accountUid: 'tw-new' });

  // 2) 全新画师同时绑定两个站点 Y + TWITTER (均为 first_full_done=0，无旧图/本地文件)
  const freshArtist = identity.createArtist({ status: 'confirmed' });
  identity.addAccount({ artistId: freshArtist, platform: 'Y', accountUid: 'y-fresh' });
  identity.addAccount({ artistId: freshArtist, platform: 'TWITTER', accountUid: 'tw-fresh' });

  // 3) 仅有本地已下载文件的旧画师首次绑定线上站点 TWITTER (first_full_done=0)
  const localOnlyArtist = identity.createArtist({ status: 'confirmed' });
  identity.addAccount({ artistId: localOnlyArtist, platform: 'TWITTER', accountUid: 'tw-local' });
  crawl.db.prepare('INSERT INTO local_file (artist_id, rel_path, present, owned) VALUES (?, ?, 1, 1)')
    .run(localOnlyArtist, 'local/old.jpg');

  const recordsByKey = new Map([
    ['Y:y-old', [makeRecord('Y', 101)]],
    ['TWITTER:tw-new', [makeRecord('TWITTER', 201), makeRecord('TWITTER', 202)]],
    ['Y:y-fresh', [makeRecord('Y', 301)]],
    ['TWITTER:tw-fresh', [makeRecord('TWITTER', 302)]],
    ['TWITTER:tw-local', [makeRecord('TWITTER', 401)]],
  ]);

  const gates = createGates({
    repository: crawl.repository,
    clock: crawl.clock,
    onNewSiteReleased: (detail) => events.push(detail),
  });
  const engine = createEngine({
    repository: crawl.repository,
    rounds: crawl.rounds,
    scheduler: crawl.scheduler,
    gates,
    admission: crawl.admission,
    accountsOf: (artistId) => identity.listAccounts(artistId),
    fetchRecords: async (platform, uid) => recordsByKey.get(`${platform}:${uid}`) ?? [],
    authorization: () => ({ accountUid: 'auth-1' }),
    pairs: {
      cover: async () => ({ ok: true }),
      similarity: async () => ({ ok: true }),
    },
    clock: crawl.clock,
  });

  const round = crawl.repository.createRound({ batchId: 'b-new-site', kind: 'incremental', startedAt: now });
  const t1 = crawl.repository.createTask({ roundId: round.id, artistId: existingArtist, tier: 1, scope: 'incremental', now });
  const t2 = crawl.repository.createTask({ roundId: round.id, artistId: freshArtist, tier: 1, scope: 'full_history', now });
  const t3 = crawl.repository.createTask({ roundId: round.id, artistId: localOnlyArtist, tier: 1, scope: 'full_history', now });

  now = 20000;
  await engine.executeTask(t1);
  now = 21000;
  await engine.executeTask(t2);
  now = 22000;
  await engine.executeTask(t3);

  const rowsOf = (artistId) => crawl.db.prepare(
    'SELECT source, release_state, initial_site, released_at FROM crawl_work WHERE artist_id = ? ORDER BY id',
  ).all(artistId);

  const existingRows = rowsOf(existingArtist);
  assert.equal(existingRows.find((r) => r.source === 'Y').initial_site, 0, '旧站日常增量不标 initial_site');
  const twRows = existingRows.filter((r) => r.source === 'TWITTER');
  assert.equal(twRows.length, 2);
  assert.ok(twRows.every((r) => r.initial_site === 1 && r.release_state === 'released' && r.released_at === 20000));

  const freshRows = rowsOf(freshArtist);
  assert.equal(freshRows.length, 2);
  assert.ok(freshRows.every((r) => r.initial_site === 0), '新画师首次全量(含双站并行)均不标 initial_site');

  const localRows = rowsOf(localOnlyArtist);
  assert.equal(localRows.length, 1);
  assert.equal(localRows[0].initial_site, 1, '仅有本地旧图的画师新增站点标 initial_site=1');

  assert.ok(events.some((e) => e.artistIds.includes(existingArtist) && e.releasedAt === 20000));
  assert.ok(!events.some((e) => e.artistIds.includes(freshArtist)));
  assert.ok(events.some((e) => e.artistIds.includes(localOnlyArtist) && e.releasedAt === 22000));
});

test('端到端: newSiteOnly 完整相似簇(running 轮+穿透分辨率+黑名单) + DPY 保护 + 水位防竞态与显式已看', async (t) => {
  let now = 1000;
  const env = createWaterfallEnv(t, { now });
  const clock = () => now;
  const dpyRepo = createDpyRepository(env.db, { clock });
  const simStores = createSimilarityStores(env.db, { clock });

  const artistId = env.seed.artist({ selected: true });
  const accYId = env.identityRepo.addAccount({ artistId, platform: 'Y', accountUid: 'y-1' });
  env.crawlRepo.setAccountFirstFullDone(accYId, true);
  env.identityRepo.addAccount({ artistId, platform: 'TWITTER', accountUid: 'tw-1' });
  const round = env.seed.round();

  // 旧图与 DPY 边界(postedAt=500, updated_at=1000)
  const boundaryWork = env.seed.work({ source: 'Y', sourcePid: '10', postedAt: 500, resolution: '2000x2000' });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: boundaryWork });

  // 同簇已下载低分辨率原图 (600x400 < 1500, postedAt=100 早于 DPY 边界)
  const origWork = env.seed.work({ source: 'Y', sourcePid: '11', postedAt: 100, resolution: '600x400' });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: origWork });
  env.seed.localFile({
    artistId,
    relPath: 'artist/orig.jpg',
    owned: 1,
    present: 1,
    versionId: env.seed.versionIdOf(origWork),
  });

  // 同簇旧站未下载图 (postedAt=150 早于 DPY 边界)
  const oldPeerWork = env.seed.work({ source: 'Y', sourcePid: '12', postedAt: 150, resolution: '2000x2000' });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: oldPeerWork });

  // 同簇黑名单图（应被黑名单过滤，不穿透）
  const blockedPeer = env.seed.work({ source: 'Y', sourcePid: '13', postedAt: 160, resolution: '2000x2000', tags: ['badtag'] });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: blockedPeer });

  // 无关旧图（高分辨率、晚于 DPY 边界，但在 newSiteOnly 中必须剔除）
  const unrelatedWork = env.seed.work({ source: 'Y', sourcePid: '14', postedAt: 900, resolution: '2000x2000' });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: unrelatedWork });

  // 在 t=1000 落 DPY 标记点（Y 平台）
  env.db.prepare('INSERT INTO dpy_marker (artist_id, platform, boundary_work_id, updated_at) VALUES (?, ?, ?, ?)')
    .run(artistId, 'Y', boundaryWork, 1000);

  // t=2000：新站延迟老图 N1 (postedAt=200 <= 500, initial_site=1, released_at=2000) 入流
  now = 2000;
  const newWork1 = env.seed.work({ source: 'TWITTER', sourcePid: '201', postedAt: 200, resolution: '2000x2000' });
  const cw1 = env.crawlRepo.recordWork({ roundId: round.id, source: 'TWITTER', workId: newWork1, artistId, releaseState: 'candidate', now, initialSite: true });
  env.crawlRepo.setWorkReleaseState(cw1.id, 'released', 2000);

  // 同时加一条仍在 gate_pending 的新站图，验证 hasPendingNewSite
  const pendingNewWork = env.seed.work({ source: 'TWITTER', sourcePid: '202', postedAt: 210, resolution: '2000x2000' });
  const cwPending = env.crawlRepo.recordWork({ roundId: round.id, source: 'TWITTER', workId: pendingNewWork, artistId, releaseState: 'candidate', now, initialSite: true });
  env.crawlRepo.setWorkReleaseState(cwPending.id, 'gate_pending');

  // 相似轮尚未 completed（模拟刚过准入，仅有 similarity_pair 的 completed match 事实！）
  simStores.pairs.savePairFacts([
    { artistId, workId: newWork1, pageKey: null, peerWorkId: origWork, peerPageKey: null, pairResult: 'match', pairState: 'completed', pairOrigin: 'admission' },
    { artistId, workId: newWork1, pageKey: null, peerWorkId: oldPeerWork, peerPageKey: null, pairResult: 'match', pairState: 'completed', pairOrigin: 'admission' },
    { artistId, workId: newWork1, pageKey: null, peerWorkId: blockedPeer, peerPageKey: null, pairResult: 'match', pairState: 'completed', pairOrigin: 'admission' },
  ]);

  // 开启黑名单 + 分辨率筛选 (width >= 1500)
  env.prefs.set('waterfall_blacklist', JSON.stringify(['badtag']));
  env.prefs.set('waterfall_resolution_filter', JSON.stringify({
    enabled: true,
    root: { kind: 'cmp', axis: 'width', op: 'gte', value: 1500 },
  }));

  const panelPublished = [];
  const domain = createWaterfallDomain({
    db: env.db,
    identityRepo: env.identityRepo,
    crawlRepo: env.crawlRepo,
    libraryRepo: env.libraryRepo,
    adapterRegistry: env.adapterRegistry,
    similarityRead: simStores.ports.read,
    markers: (ids) => dpyRepo.listMarkers(ids),
    clock,
  });
  const routes = createWaterfallRoutes({
    domain,
    reveal: createReveal({ libraryRoot: () => '/lib-root' }),
    publishPanel: (detail) => panelPublished.push(detail),
  });
  const route = (method, path) => routes.find((r) => r.method === method && r.path === path).handler;

  // 1a) 常规严格模式下：标记点(t=1000)后入流的新站延迟老图(t=2000, postedAt=200)不被旧标记点隐藏
  const normalStrict = await route('GET', '/api/waterfall')({
    query: new URLSearchParams({ strict: 'strict' }),
  });
  const normalStrictIds = new Set(normalStrict.items.map((c) => c.workId));
  assert.ok(normalStrictIds.has(newWork1), '新站延迟老图在常规严格模式下不被旧 DPY 隐藏');
  assert.ok(!normalStrictIds.has(oldPeerWork), '旧站早于 DPY 边界的老图仍被常规严格模式隐藏');
  assert.ok(normalStrictIds.has(unrelatedWork), '晚于 DPY 边界的常规图正常显示');

  // 1b) GET /api/waterfall?newSiteOnly=1&strict=strict
  const view1 = await route('GET', '/api/waterfall')({
    query: new URLSearchParams({ strict: 'strict', newSiteOnly: '1' }),
  });
  assert.equal(view1.newSiteOnly, true);
  assert.equal(view1.newSiteWatermark, 2000);
  const view1Ids = new Set(view1.items.map((c) => c.workId));
  assert.deepEqual(view1Ids, new Set([newWork1, origWork, oldPeerWork]), '完整相似簇含低分辨率已下载原图与旧站 peer，排除黑名单与无关旧图');
  assert.equal(view1.items.find((c) => c.workId === origWork).localOriginal, true);
  assert.ok(view1.items.every((c) => c.clusterSize === 3), '三张图在同一相似簇');

  // 2) 打开 newSiteOnly 不自动清除水位：画师面板仍统计 count=1
  const panelBeforeAck = listArtistPanel(env.identityRepo, { newSiteOf: createArtistNewSiteRead(env.db) });
  const rowBefore = panelBeforeAck.artists.find((a) => a.artistId === artistId);
  assert.deepEqual(rowBefore.newSiteWorks, { count: 1, maxReleasedAt: 2000, sources: ['TWITTER'] });
  assert.equal(rowBefore.hasPendingNewSite, true);

  // 3) 竞态防误消：在用户浏览快照期间，t=3000 释放了下一批新站图 N2
  now = 3000;
  env.crawlRepo.setWorkReleaseState(cwPending.id, 'released', 3000);

  // 用户点击 [标记本批已看] 提交旧快照水位 2000
  const ackRes = await route('POST', '/api/waterfall/new-site/ack')({
    body: { artistIds: [artistId], upToReleasedAt: view1.newSiteWatermark },
  });
  assert.equal(ackRes.ok, true);
  assert.equal(panelPublished.length, 1);

  // N1(2000) 已清除，但 N2(3000) 必须保留未看！
  const panelAfterAck = listArtistPanel(env.identityRepo, { newSiteOf: createArtistNewSiteRead(env.db) });
  assert.deepEqual(panelAfterAck.artists.find((a) => a.artistId === artistId).newSiteWorks, {
    count: 1,
    maxReleasedAt: 3000,
    sources: ['TWITTER'],
  });
  const view2 = await route('GET', '/api/waterfall')({
    query: new URLSearchParams({ strict: 'strict', newSiteOnly: '1' }),
  });
  assert.deepEqual(view2.items.map((c) => c.workId), [pendingNewWork]);
  assert.equal(view2.newSiteWatermark, 3000);

  // 传更旧水位(1500)不会倒退 ack_released_at
  await route('POST', '/api/waterfall/new-site/ack')({
    body: { artistIds: [artistId], upToReleasedAt: 1500 },
  });
  assert.equal(
    env.db.prepare('SELECT ack_released_at FROM artist_new_site_ack WHERE artist_id = ?').get(artistId).ack_released_at,
    2000,
  );

  // 4) 重设 DPY 标记点(t=4000)同步推进水位，清除 N2(3000)
  now = 4000;
  const dpyComp = createDpyComputation({
    repository: dpyRepo,
    identityRepo: env.identityRepo,
    pagesOf: (query) => domain.pageDates.pagesOf(query),
    postedAtOf: (workId) => domain.postedAt.postedAtOf(workId),
    accountBoundaryOf: () => ({ ok: true }),
  });
  dpyComp.mark({ anchorWorkId: unrelatedWork });

  const panelAfterDpy = listArtistPanel(env.identityRepo, { newSiteOf: createArtistNewSiteRead(env.db) });
  assert.equal(panelAfterDpy.artists.find((a) => a.artistId === artistId).newSiteWorks, undefined);

  // 5) 备份与导入受管表已登记 artist_new_site_ack
  assert.ok(MANAGED_TABLES.includes('artist_new_site_ack'));
  assert.ok('artist_new_site_ack' in importTables);
});
