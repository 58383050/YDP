// 通用契约测试：新站入流计数与过滤口径统一、页码恢复参数、快路径 ack 受理（进程/HTTP/SSE/SQLite 黑盒契约）。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer, startServer } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after);

function resetDb(srv) {
  const db = srv.openDb();
  db.exec(
    'DELETE FROM artist_new_site_ack; DELETE FROM crawl_work; DELETE FROM work_version; DELETE FROM work_source;'
    + 'DELETE FROM work; DELETE FROM crawl_round; DELETE FROM artist_selection; DELETE FROM artist_name; DELETE FROM artist;',
  );
  const baseTs = 1700000000000;
  const addArtist = (name, selected = true) => {
    const id = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
    db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, ?, 'current', 'manual')").run(id, name);
    if (selected) db.prepare('INSERT INTO artist_selection (artist_id) VALUES (?)').run(id);
    return id;
  };
  const addRound = (batchId) => Number(
    db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES (?, 'incremental', 'closed', ?)")
      .run(batchId, baseTs).lastInsertRowid,
  );
  const addWork = (source, pid, postedAt) => {
    const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(baseTs).lastInsertRowid);
    db.prepare(
      "INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, ?, ?, 'available', NULL, ?)",
    ).run(workId, source, String(pid), postedAt);
    db.prepare(
      "INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, created_at) VALUES (?, ?, ?, '800x600', NULL, ?)",
    ).run(workId, source, String(pid), baseTs);
    return workId;
  };
  const release = (roundId, source, workId, artistId, { initialSite = 0, releasedAt = null } = {}) => {
    db.prepare(
      "INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, initial_site, released_at) VALUES (?, ?, ?, ?, 'released', ?, ?, ?)",
    ).run(roundId, source, workId, artistId, releasedAt ?? baseTs, initialSite ? 1 : 0, releasedAt);
  };
  return { db, baseTs, addArtist, addRound, addWork, release };
}

test('新站口径统一: 老站已发布作品被新站重复抓到时不计入横幅数量，计数与 newSiteOnly 瀑布流严格一致', async () => {
  const srv = getServer();
  const { db, baseTs, addArtist, addRound, addWork, release } = resetDb(srv);
  const artistId = addArtist('BannerMain', true);
  const oldRound = addRound('banner-old');
  const newRound = addRound('banner-new');

  // 3 张老站 P 先发布（含历史无 released_at 情形），随后新站 D 重复入流 initial_site=1
  for (let i = 0; i < 3; i += 1) {
    const workId = addWork('P', 1000 + i, baseTs + 100 + i);
    db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (?, 'D', ?, 'available', ?)")
      .run(workId, String(2000 + i), baseTs + 100 + i);
    release(oldRound, 'P', workId, artistId);
    release(newRound, 'D', workId, artistId, { initialSite: 1, releasedAt: baseTs + 5000 });
  }

  // 2 张真正由新站 D 首次引入的新作品
  const freshWorkIds = [];
  for (let i = 0; i < 2; i += 1) {
    const workId = addWork('D', 3000 + i, baseTs + 200 + i);
    release(newRound, 'D', workId, artistId, { initialSite: 1, releasedAt: baseTs + 6000 });
    freshWorkIds.push(workId);
  }

  // 另一位画师：全部新站行都是老站已有作品，横幅应完全归零（无新站提醒）
  const dupOnlyArtist = addArtist('BannerDupOnly', false);
  const dupOnlyWork = addWork('P', 9001, baseTs + 300);
  release(oldRound, 'P', dupOnlyWork, dupOnlyArtist);
  release(newRound, 'D', dupOnlyWork, dupOnlyArtist, { initialSite: 1, releasedAt: baseTs + 7000 });
  db.close();

  const panel = await srv.request('GET', '/api/artist-panel');
  assert.equal(panel.status, 200);
  const rowMain = panel.body.artists.find((a) => a.artistId === artistId);
  const rowDupOnly = panel.body.artists.find((a) => a.artistId === dupOnlyArtist);

  assert.deepEqual(rowMain.newSiteWorks, {
    count: 2,
    maxReleasedAt: baseTs + 6000,
    sources: ['D'],
  }, '面板计数必须只算新站首次引入的 2 张作品，排除老站已发布的 3 张');
  assert.equal(rowDupOnly.newSiteWorks, undefined, '全部为老站重复作品时不应产生新站提醒');

  const wf = await srv.request('GET', `/api/waterfall?artistId=${artistId}&strict=lenient&newSiteOnly=1`);
  assert.equal(wf.status, 200);
  assert.equal(wf.body.items.length, 2);
  assert.deepEqual(wf.body.items.map((c) => c.workId).sort((a, b) => a - b), freshWorkIds.sort((a, b) => a - b));
  assert.equal(wf.body.newSiteWatermark, baseTs + 6000);

  const wfDupOnly = await srv.request('GET', `/api/waterfall?artistId=${dupOnlyArtist}&strict=lenient&newSiteOnly=1`);
  assert.equal(wfDupOnly.status, 200);
  assert.deepEqual(wfDupOnly.body.items, []);
  assert.equal(wfDupOnly.body.newSiteWatermark, null);
});

test('瀑布流页码恢复契约: GET /api/waterfall?page=N 直接返回目标页并做上界夹取与非法值拒绝', async () => {
  const srv = getServer();
  const { db, baseTs, addArtist, addRound, addWork, release } = resetDb(srv);
  const artistId = addArtist('PageRestore', true);
  const round = addRound('page-restore');
  for (let i = 0; i < 85; i += 1) {
    const workId = addWork('Y', 5000 + i, baseTs + i * 10);
    release(round, 'Y', workId, artistId);
  }
  db.close();

  const page2 = await srv.request('GET', `/api/waterfall?artistId=${artistId}&strict=lenient&page=2`);
  assert.equal(page2.status, 200);
  assert.equal(page2.body.page, 2);
  assert.equal(page2.body.pageCount, 3);
  assert.equal(page2.body.items.length, 40);

  const clamped = await srv.request('GET', `/api/waterfall?artistId=${artistId}&strict=lenient&page=99`);
  assert.equal(clamped.status, 200);
  assert.equal(clamped.body.page, 3);
  assert.equal(clamped.body.items.length, 5);

  const badZero = await srv.request('GET', `/api/waterfall?artistId=${artistId}&page=0`);
  assert.equal(badZero.status, 400);
  const badNan = await srv.request('GET', `/api/waterfall?artistId=${artistId}&page=abc`);
  assert.equal(badNan.status, 400);
});

test('新站 ack 纳入首屏快路径并经 HTTP 静默推进水位', async (t) => {
  // 独立 --desktop 进程验证启动快路径直接受理 POST /api/waterfall/new-site/ack 并经 SSE 推送面板变更。
  const srv = await startServer(t, { args: ['--desktop'] });
  const { db, baseTs, addArtist, addRound, addWork, release } = resetDb(srv);
  const artistId = addArtist('AckArtist', true);
  const round = addRound('ack-round');
  const workId = addWork('D', 7001, baseTs + 500);
  release(round, 'D', workId, artistId, { initialSite: 1, releasedAt: baseTs + 8000 });
  db.close();

  const sse = await srv.openSse();
  const ack = await srv.request('POST', '/api/waterfall/new-site/ack', {
    artistIds: [artistId],
    upToReleasedAt: baseTs + 8000,
  });
  assert.equal(ack.status, 200);
  assert.equal(ack.body.ok, true);

  const ev = await sse.waitEvent(
    (item) => item.event === 'panel-changed' && item.data?.kind === 'new-site-ack',
    5000,
  );
  assert.deepEqual(ev.data.artistIds, [artistId]);
  assert.equal(ev.data.upToReleasedAt, baseTs + 8000);
  sse.close();

  const panel = await srv.request('GET', '/api/artist-panel');
  assert.equal(panel.status, 200);
  assert.equal(panel.body.artists.find((a) => a.artistId === artistId).newSiteWorks, undefined);
});
