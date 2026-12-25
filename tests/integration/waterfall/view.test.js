// B05 M1 集成：读模型生产链与 posted_at 写入链（HTTP/SQLite 读面全部走真实进程黑盒契约）。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';
import { createWaterfallEnv } from './_waterfall-fixture.js';
import { fakeMoebooru, fakeDanbooru } from '../platform/_fixture.js';
import { createMoebooruClient } from '../../../src/server/platform/adapters/yandere.js';
import { createDanbooruClient } from '../../../src/server/platform/adapters/danbooru.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createBackfill } from '../../../src/server/platform/works/backfill.js';

const getServer = createSharedServer(before, after);

function resetDb(srv) {
  const db = srv.openDb();
  db.exec(
    'DELETE FROM ui_pref; DELETE FROM work_meta; DELETE FROM similarity_pair; DELETE FROM similarity_cluster_member;'
    + 'DELETE FROM similarity_cluster; DELETE FROM similarity_round_page; DELETE FROM similarity_round;'
    + 'DELETE FROM local_file; DELETE FROM crawl_work; DELETE FROM work_version; DELETE FROM work_source;'
    + 'DELETE FROM work; DELETE FROM crawl_round; DELETE FROM artist_selection; DELETE FROM artist_name; DELETE FROM artist;',
  );
  const baseTs = 1700000000000;
  const addArtist = (name, selected = true) => {
    const id = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
    db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, ?, 'current', 'manual')").run(id, name);
    if (selected) db.prepare('INSERT INTO artist_selection (artist_id) VALUES (?)').run(id);
    return id;
  };
  const addRound = (batchId = 'v-r1') => Number(
    db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES (?, 'incremental', 'closed', ?)")
      .run(batchId, baseTs).lastInsertRowid,
  );
  const addWork = (roundId, artistId, source, sourcePid, postedAt, { pages = 0, resolution = '800x1200', tags = [] } = {}) => {
    const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(baseTs).lastInsertRowid);
    db.prepare(
      "INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, ?, ?, 'available', NULL, ?)",
    ).run(workId, source, String(sourcePid), postedAt);
    const versionIds = {};
    if (pages > 0) {
      for (let i = 0; i < pages; i += 1) {
        const pk = `p${i}`;
        versionIds[pk] = Number(
          db.prepare("INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, created_at) VALUES (?, ?, ?, ?, ?, ?)")
            .run(workId, source, String(sourcePid), resolution, pk, baseTs).lastInsertRowid,
        );
      }
    } else {
      versionIds.single = Number(
        db.prepare("INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, created_at) VALUES (?, ?, ?, ?, NULL, ?)")
          .run(workId, source, String(sourcePid), resolution, baseTs).lastInsertRowid,
      );
    }
    if (tags.length > 0) {
      db.prepare("INSERT INTO work_meta (work_id, tags_json, meta_source, updated_at) VALUES (?, ?, ?, ?)")
        .run(workId, JSON.stringify({ tags, types: {} }), source, baseTs);
    }
    db.prepare(
      "INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at) VALUES (?, ?, ?, ?, 'released', ?)",
    ).run(roundId, source, workId, artistId, baseTs);
    return { workId, versionIds };
  };
  return { db, addArtist, addRound, addWork };
}

// 说明：640 ensureArtistFromFolder 与 642 fakeMoebooru/fakeDanbooru→backfill 无对应任意 origin HTTP 触发端点，保留内部链验证。
test('640 首次收录遵循「导入时仅勾选新画师」设置（默认不叠加，开启独占勾选入瀑布流）', (t) => {
  const env = createWaterfallEnv(t);
  const priorId = env.seed.artist({ selected: true });
  const skippedId = env.identityRepo.ensureArtistFromFolder('some-artist-default-off');
  assert.equal(env.identityRepo.isSelected(skippedId), false);
  assert.deepEqual(env.identityRepo.listSelection(), [priorId]);
  env.prefs.set('import_select_only_new_artist', 'true');
  const artistId = env.identityRepo.ensureArtistFromFolder('some-artist');
  assert.deepEqual(env.identityRepo.listSelection(), [artistId]);
  const round = env.seed.round();
  const workId = env.seed.work({ source: 'Y', sourcePid: '100', postedAt: 1000, tags: ['a'] });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId });
  const { items } = env.view.buildView({});
  assert.equal(items.length, 1);
  assert.equal(items[0].workId, workId);
});

test('642 posted_at 写入链', async (t) => {
  const fake = await fakeMoebooru(t, {
    posts: [
      { id: 11, md5: 'aaa1', tags: 'a b', width: 100, height: 200, file_url: 'x', created_at: 1700000100 },
      { id: 12, md5: 'aaa2', tags: 'a', width: 300, height: 400, file_url: 'y', created_at: 1700000200 },
    ],
  });
  const env = createWaterfallEnv(t);
  const client = createMoebooruClient({ origin: fake.origin });
  const fetcher = createRecordFetcher({
    login: { cookiesFor: () => '' },
    clients: () => client,
    pool: { run: async (_task, fn) => fn({ port: 0 }) },
  });
  const backfill = createBackfill(env.db, { now: env.clock });
  const result = await backfill.runBackfill('Y', async () => fetcher.fetchAccountRecords('Y', 'uid'));
  assert.equal(result.independent, 2);
  const rows = env.db.prepare('SELECT source_pid, posted_at FROM work_source WHERE source = ? ORDER BY source_pid').all('Y').map((r) => ({ ...r }));
  assert.deepEqual(rows, [
    { source_pid: '11', posted_at: 1700000100 * 1000 },
    { source_pid: '12', posted_at: 1700000200 * 1000 },
  ]);
  const fakeD = await fakeDanbooru(t);
  fakeD.state.posts = [{ id: 21, md5: 'bbb1', tag_string: 'c', file_url: 'z', source: null, created_at: '2026-01-02T03:04:05Z' }];
  const clientD = createDanbooruClient({ origin: fakeD.origin });
  const fetcherD = createRecordFetcher({ login: { cookiesFor: () => '' }, clients: () => clientD, pool: { run: async (_t, fn) => fn({ port: 0 }) } });
  await backfill.runBackfill('D', async () => fetcherD.fetchAccountRecords('D', 'uid2'));
  assert.equal(env.db.prepare("SELECT posted_at FROM work_source WHERE source = 'D'").get().posted_at, Date.parse('2026-01-02T03:04:05Z'));
  const artistId = env.identityRepo.ensureArtistFromFolder('wf');
  env.identityRepo.setSelection(artistId, true);
  const round = env.seed.round();
  for (const w of env.db.prepare('SELECT id FROM work').all()) {
    env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: w.id });
  }
  const { items } = env.view.buildView({});
  assert.deepEqual(items.filter((c) => c.sources[0].source === 'Y').map((c) => c.sources[0].postedAt), [1700000100 * 1000, 1700000200 * 1000]);
});

test('646 同PID各页独立卡片', async () => {
  const srv = getServer();
  const { db, addArtist, addRound, addWork } = resetDb(srv);
  const artistId = addArtist('Pages646', false);
  const roundId = addRound();
  const w = addWork(roundId, artistId, 'P', '900', 500, { pages: 2 });
  db.prepare('INSERT INTO local_file (artist_id, rel_path, present, owned, version_id) VALUES (?, ?, 1, 1, ?)')
    .run(artistId, 'artist/900 p0 画师.jpg', w.versionIds.p0);
  db.close();

  const { items } = (await srv.request('GET', `/api/waterfall?artistId=${artistId}`)).body;
  assert.equal(items.length, 2);
  assert.deepEqual(items.map((c) => c.pageKey), ['p0', 'p1']);
  assert.equal(items[0].owned, 1);
  assert.equal(items[1].owned, null);
  assert.equal(items[1].relPath, null);
});

test('649 勾选名单持久', async () => {
  const srv = getServer();
  const { db, addArtist, addRound, addWork } = resetDb(srv);
  const selected = addArtist('Sel649', true);
  const unselected = addArtist('Unsel649', false);
  const roundId = addRound();
  const w1 = addWork(roundId, selected, 'Y', '1', 100).workId;
  addWork(roundId, unselected, 'Y', '2', 200);
  db.close();

  const { items } = (await srv.request('GET', '/api/waterfall')).body;
  assert.deepEqual(items.map((c) => c.workId), [w1]);
});

test('667 生产调用链', async () => {
  const srv = getServer();
  const { db, addArtist, addRound, addWork } = resetDb(srv);
  const artistId = addArtist('Chain667', false);
  const roundId = addRound();
  const wNew = addWork(roundId, artistId, 'Y', '11', 200).workId;
  const wOld = addWork(roundId, artistId, 'P', '10', 100).workId;
  const wMid = addWork(roundId, artistId, 'D', '12', 150).workId;
  db.close();

  const { items } = (await srv.request('GET', `/api/waterfall?artistId=${artistId}`)).body;
  assert.deepEqual(items.map((c) => c.workId), [wOld, wMid, wNew]);
});

test('112 筛后逻辑分页边界', async () => {
  const srv = getServer();
  const { db, addArtist, addRound, addWork } = resetDb(srv);
  const artistId = addArtist('Page112', false);
  const roundId = addRound();
  for (let i = 1; i <= 41; i += 1) addWork(roundId, artistId, 'Y', String(i), i * 10);
  db.close();

  const head = (await srv.request('GET', `/api/waterfall?artistId=${artistId}`)).body;
  assert.equal(head.items.length, 40);
  assert.equal(head.page, 1);
  assert.equal(head.pageSize, 40);
  assert.equal(head.totalKnown, true);
  assert.equal(head.pageCountConfirmed, true);
  const next = await srv.request(
    'GET',
    `/api/waterfall/page?viewId=${encodeURIComponent(head.viewId)}&version=${head.version}&page=2`,
  );
  assert.equal(next.status, 200);
  assert.equal(next.body.items.length, 1);
  assert.equal(next.body.page, 2);
});

test('114 超大页归末页原子提交', async () => {
  const srv = getServer();
  const { db, addArtist, addRound, addWork } = resetDb(srv);
  const artistId = addArtist('Page114', false);
  const roundId = addRound();
  for (let i = 1; i <= 45; i += 1) addWork(roundId, artistId, 'Y', String(i), i * 10);
  db.close();

  const head = (await srv.request('GET', `/api/waterfall?artistId=${artistId}`)).body;
  const far = await srv.request(
    'GET',
    `/api/waterfall/page?viewId=${encodeURIComponent(head.viewId)}&version=${head.version}&page=9999`,
  );
  assert.deepEqual({ status: far.status, page: far.body.page, count: far.body.items.length }, { status: 200, page: 2, count: 5 });
  const stale = await srv.request(
    'GET',
    `/api/waterfall/page?viewId=${encodeURIComponent(head.viewId)}&version=${head.version - 1}&page=1`,
  );
  assert.deepEqual({ status: stale.status, error: stale.body.error }, { status: 409, error: 'stale_view' });
  const other = await srv.request(
    'GET',
    `/api/waterfall/page?viewId=wf-other&version=${head.version}&page=1`,
  );
  assert.deepEqual({ status: other.status, error: other.body.error }, { status: 409, error: 'stale_view' });
});

test('115 冻结与刷新替换', async () => {
  const srv = getServer();
  const { db, addArtist, addRound, addWork } = resetDb(srv);
  const artistId = addArtist('Snap115', false);
  const roundId = addRound();
  addWork(roundId, artistId, 'Y', '1', 100);
  const v1 = (await srv.request('GET', `/api/waterfall?artistId=${artistId}`)).body;
  assert.equal(v1.items.length, 1);

  addWork(roundId, artistId, 'Y', '2', 200);
  db.close();
  const v2 = (await srv.request('POST', '/api/waterfall/refresh', { viewId: v1.viewId, artistId })).body;
  assert.equal(v2.viewId, v1.viewId);
  assert.equal(v2.version, v1.version + 1);
  assert.equal(v2.items.length, 2);

  const stale = await srv.request(
    'GET',
    `/api/waterfall/page?viewId=${encodeURIComponent(v1.viewId)}&version=${v1.version}&page=1`,
  );
  assert.deepEqual({ status: stale.status, error: stale.body.error }, { status: 409, error: 'stale_view' });
  const kept = await srv.request(
    'GET',
    `/api/waterfall/page?viewId=${encodeURIComponent(v2.viewId)}&version=${v2.version}&page=1`,
  );
  assert.equal(kept.status, 200);
  assert.deepEqual(kept.body.items.map((c) => c.workId), v2.items.map((c) => c.workId));
});

test('4 黑名单经 ui_pref 生效（不删数据）', async () => {
  const srv = getServer();
  const { db, addArtist, addRound, addWork } = resetDb(srv);
  const artistId = addArtist('Black4', false);
  const roundId = addRound();
  addWork(roundId, artistId, 'Y', '1', 100, { tags: ['東方'] });
  const wKeep = addWork(roundId, artistId, 'Y', '2', 200, { tags: ['scenery'] }).workId;

  assert.equal((await srv.request('PUT', '/api/ui-prefs/waterfall_blacklist', { value: ['東方'] })).status, 200);
  const { items } = (await srv.request('GET', `/api/waterfall?artistId=${artistId}`)).body;
  assert.deepEqual(items.map((c) => c.workId), [wKeep]);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM work_source').get().n, 2);

  assert.equal((await srv.request('PUT', '/api/ui-prefs/waterfall_blacklist', { value: [] })).status, 200);
  assert.equal((await srv.request('GET', `/api/waterfall?artistId=${artistId}`)).body.items.length, 2);
  db.close();
});
