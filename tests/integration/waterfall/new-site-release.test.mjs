import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../helpers/server-contract.mjs';
import { createWaterfallEnv } from './_waterfall-fixture.js';
import { setupCrawl } from '../../unit/crawl/_crawl-fixture.js';
import { createEngine } from '../../../src/server/crawl/engine.js';
import { createGates } from '../../../src/server/crawl/gates.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createDpyRepository } from '../../../src/server/dpy/repository.js';
import { createDpyComputation } from '../../../src/server/dpy/computation.js';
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

// 说明：本用例强依赖 createEngine 的 fetchRecords/pairs 注入桩验证 initial_site 判定规则，保留内部夹具验证。
test('新站图判定: 已有旧站/旧图画师新增站点标 initial_site=1；新画师首抓(含双站)与常规增量均为 0', async (t) => {
  let now = 10000;
  const crawl = setupCrawl(t, { clock: () => now });
  const identity = createIdentityRepository(crawl.db);
  const events = [];

  const existingArtist = identity.createArtist({ status: 'confirmed' });
  const oldAccId = identity.addAccount({ artistId: existingArtist, platform: 'Y', accountUid: 'y-old' });
  crawl.repository.setAccountFirstFullDone(oldAccId, true);
  identity.addAccount({ artistId: existingArtist, platform: 'TWITTER', accountUid: 'tw-new' });

  const freshArtist = identity.createArtist({ status: 'confirmed' });
  identity.addAccount({ artistId: freshArtist, platform: 'Y', accountUid: 'y-fresh' });
  identity.addAccount({ artistId: freshArtist, platform: 'TWITTER', accountUid: 'tw-fresh' });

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
  const srv = await startServer(t, { createLibraryRoot: false });
  const db = srv.openDb();
  const baseTs = 1000;
  // 不勾选画师，经 artistId 读取以避免后台相似轮抢跑（并规避非激活源封面空指针）。
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, 'NewSiteE2E', 'current', 'manual')").run(artistId);
  db.prepare("INSERT INTO account (artist_id, platform, account_uid, display_name, first_full_done) VALUES (?, 'Y', 'y-1', 'y-1', 1)").run(artistId);
  db.prepare("INSERT INTO account (artist_id, platform, account_uid, display_name, first_full_done) VALUES (?, 'TWITTER', 'tw-1', 'tw-1', 0)").run(artistId);
  const roundId = Number(
    db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('ns-e2e', 'incremental', 'closed', 1000)")
      .run().lastInsertRowid,
  );
  const addWork = (source, pid, postedAt, resolution, tags = []) => {
    const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(baseTs).lastInsertRowid);
    db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, ?, ?, 'available', NULL, ?)")
      .run(workId, source, String(pid), postedAt);
    const versionId = Number(
      db.prepare("INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, created_at) VALUES (?, ?, ?, ?, NULL, ?)")
        .run(workId, source, String(pid), resolution, baseTs).lastInsertRowid,
    );
    if (tags.length > 0) {
      db.prepare("INSERT INTO work_meta (work_id, tags_json, meta_source, updated_at) VALUES (?, ?, ?, ?)")
        .run(workId, JSON.stringify({ tags, types: {} }), source, baseTs);
    }
    return { workId, versionId };
  };
  const insertCw = (source, workId, releaseState, now, initialSite = 0, releasedAt = null) => Number(
    db.prepare(
      "INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, initial_site, released_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    ).run(roundId, source, workId, artistId, releaseState, now, initialSite, releasedAt).lastInsertRowid,
  );

  const boundaryWork = addWork('Y', '10', 500, '2000x2000').workId;
  insertCw('Y', boundaryWork, 'released', 1000);
  const orig = addWork('Y', '11', 100, '600x400');
  insertCw('Y', orig.workId, 'released', 1000);
  db.prepare('INSERT INTO local_file (artist_id, rel_path, present, owned, version_id) VALUES (?, ?, 1, 1, ?)')
    .run(artistId, 'artist/orig.jpg', orig.versionId);
  const oldPeerWork = addWork('Y', '12', 150, '2000x2000').workId;
  insertCw('Y', oldPeerWork, 'released', 1000);
  const blockedPeer = addWork('Y', '13', 160, '2000x2000', ['badtag']).workId;
  insertCw('Y', blockedPeer, 'released', 1000);
  const unrelatedWork = addWork('Y', '14', 900, '2000x2000').workId;
  insertCw('Y', unrelatedWork, 'released', 1000);

  db.prepare('INSERT INTO dpy_marker (artist_id, platform, boundary_work_id, updated_at) VALUES (?, ?, ?, ?)')
    .run(artistId, 'Y', boundaryWork, 1000);

  const newWork1 = addWork('TWITTER', '201', 200, '2000x2000').workId;
  insertCw('TWITTER', newWork1, 'released', 2000, 1, 2000);
  const pendingNewWork = addWork('TWITTER', '202', 210, '2000x2000').workId;
  const cwPendingId = insertCw('TWITTER', pendingNewWork, 'gate_pending', 2000, 1, null);

  const insPair = db.prepare(
    "INSERT INTO similarity_pair (artist_id, round_id, work_id, page_key, peer_work_id, peer_page_key, pair_result, pair_state, pair_origin, created_at) VALUES (?, NULL, ?, NULL, ?, NULL, 'match', 'completed', 'admission', 2000)",
  );
  for (const peer of [orig.workId, oldPeerWork, blockedPeer]) insPair.run(artistId, newWork1, peer);

  assert.equal((await srv.request('PUT', '/api/ui-prefs/waterfall_blacklist', { value: ['badtag'] })).status, 200);
  assert.equal((await srv.request('PUT', '/api/ui-prefs/waterfall_resolution_filter', {
    value: { enabled: true, root: { kind: 'cmp', axis: 'width', op: 'gte', value: 1500 } },
  })).status, 200);

  // 1a) 常规严格模式下：标记点(t=1000)后入流的新站延迟老图(t=2000, postedAt=200)不被旧标记点隐藏
  const normalStrict = (await srv.request('GET', `/api/waterfall?artistId=${artistId}&strict=strict`)).body;
  const normalStrictIds = new Set(normalStrict.items.map((c) => c.workId));
  assert.ok(normalStrictIds.has(newWork1), '新站延迟老图在常规严格模式下不被旧 DPY 隐藏');
  assert.ok(!normalStrictIds.has(oldPeerWork), '旧站早于 DPY 边界的老图仍被常规严格模式隐藏');
  assert.ok(normalStrictIds.has(unrelatedWork), '晚于 DPY 边界的常规图正常显示');

  // 1b) GET /api/waterfall?newSiteOnly=1&strict=strict
  const view1 = (await srv.request('GET', `/api/waterfall?artistId=${artistId}&strict=strict&newSiteOnly=1`)).body;
  assert.equal(view1.newSiteOnly, true);
  assert.equal(view1.newSiteWatermark, 2000);
  assert.deepEqual(new Set(view1.items.map((c) => c.workId)), new Set([newWork1, orig.workId, oldPeerWork]));
  assert.equal(view1.items.find((c) => c.workId === orig.workId).localOriginal, true);
  assert.ok(view1.items.every((c) => c.clusterSize === 3), '三张图在同一相似簇');

  // 2) 打开 newSiteOnly 不自动清除水位：画师面板仍统计 count=1
  const panelBefore = (await srv.request('GET', '/api/artist-panel')).body;
  const rowBefore = panelBefore.artists.find((a) => a.artistId === artistId);
  assert.deepEqual(rowBefore.newSiteWorks, { count: 1, maxReleasedAt: 2000, sources: ['TWITTER'] });
  assert.equal(rowBefore.hasPendingNewSite, true);

  // 3) 竞态防误消：在用户浏览快照期间，t=3000 释放了下一批新站图 N2
  db.prepare("UPDATE crawl_work SET release_state = 'released', released_at = 3000 WHERE id = ?").run(cwPendingId);
  const sse = await srv.openSse();
  const ackRes = await srv.request('POST', '/api/waterfall/new-site/ack', {
    artistIds: [artistId],
    upToReleasedAt: view1.newSiteWatermark,
  });
  assert.equal(ackRes.status, 200);
  assert.equal(ackRes.body.ok, true);
  await sse.waitEvent((item) => item.event === 'panel-changed' && item.data?.kind === 'new-site-ack', 5000);
  sse.close();

  const panelAfter = (await srv.request('GET', '/api/artist-panel')).body;
  assert.deepEqual(panelAfter.artists.find((a) => a.artistId === artistId).newSiteWorks, {
    count: 1,
    maxReleasedAt: 3000,
    sources: ['TWITTER'],
  });
  const view2 = (await srv.request('GET', `/api/waterfall?artistId=${artistId}&strict=strict&newSiteOnly=1`)).body;
  assert.deepEqual(view2.items.map((c) => c.workId), [pendingNewWork]);
  assert.equal(view2.newSiteWatermark, 3000);

  // 传更旧水位(1500)不会倒退 ack_released_at
  await srv.request('POST', '/api/waterfall/new-site/ack', {
    artistIds: [artistId],
    upToReleasedAt: 1500,
  });
  assert.equal(
    db.prepare('SELECT ack_released_at FROM artist_new_site_ack WHERE artist_id = ?').get(artistId).ack_released_at,
    2000,
  );
  db.close();

  // 4) 重设 DPY 标记点同步推进水位（真实服务未接 accountBoundaryOf 返回 503，故局部保留注入验证）。
  let now = 4000;
  const env = createWaterfallEnv(t, { now });
  const a2 = env.seed.artist({ selected: true });
  env.identityRepo.addAccount({ artistId: a2, platform: 'Y', accountUid: 'y-1' });
  const r2 = env.seed.round();
  const wOld = env.seed.work({ source: 'Y', sourcePid: '14', postedAt: 900, resolution: '2000x2000' });
  env.seed.release({ roundId: r2.id, artistId: a2, source: 'Y', workId: wOld });
  const wNew = env.seed.work({ source: 'TWITTER', sourcePid: '202', postedAt: 210, resolution: '2000x2000' });
  const cw = env.crawlRepo.recordWork({ roundId: r2.id, source: 'TWITTER', workId: wNew, artistId: a2, releaseState: 'candidate', now: 3000, initialSite: true });
  env.crawlRepo.setWorkReleaseState(cw.id, 'released', 3000);
  const dpyRepo = createDpyRepository(env.db, { clock: () => now });
  const dpyComp = createDpyComputation({
    repository: dpyRepo,
    identityRepo: env.identityRepo,
    pagesOf: (query) => env.pageDates.pagesOf(query),
    postedAtOf: (workId) => env.postedAt.postedAtOf(workId),
    accountBoundaryOf: () => ({ ok: true }),
  });
  dpyComp.mark({ anchorWorkId: wOld });
  const panelAfterDpy = listArtistPanel(env.identityRepo, { newSiteOf: createArtistNewSiteRead(env.db) });
  assert.equal(panelAfterDpy.artists.find((a) => a.artistId === a2).newSiteWorks, undefined);

  // 5) 备份与导入受管表已登记 artist_new_site_ack
  assert.ok(MANAGED_TABLES.includes('artist_new_site_ack'));
  assert.ok('artist_new_site_ack' in importTables);
});
