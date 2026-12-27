// B05 M2 集成：冻结视图的文档作用域（G-CAND-118/119/122；真实进程 HTTP 黑盒契约测试）。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after);

function seekQuery(viewId, version, page) {
  return `/api/waterfall/page?viewId=${encodeURIComponent(viewId)}&version=${version}&page=${page}`;
}

function resetAndSeed(srv, count) {
  const db = srv.openDb();
  db.exec('DELETE FROM crawl_work; DELETE FROM work_version; DELETE FROM work_source; DELETE FROM work; DELETE FROM crawl_round; DELETE FROM artist_selection; DELETE FROM artist_name; DELETE FROM artist;');
  const baseTs = 1700000000000;
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, 'SnapArtist', 'current', 'manual')").run(artistId);
  db.prepare('INSERT INTO artist_selection (artist_id) VALUES (?)').run(artistId);
  const roundId = Number(
    db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('snap-r1', 'incremental', 'closed', ?)")
      .run(baseTs).lastInsertRowid,
  );
  const addWork = (pid, postedAt) => {
    const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(baseTs).lastInsertRowid);
    db.prepare(
      "INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, 'Y', ?, 'available', NULL, ?)",
    ).run(workId, String(pid), postedAt);
    db.prepare(
      "INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, created_at) VALUES (?, 'Y', ?, '800x600', NULL, ?)",
    ).run(workId, String(pid), baseTs);
    db.prepare(
      "INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at) VALUES (?, 'Y', ?, ?, 'released', ?)",
    ).run(roundId, workId, artistId, baseTs);
  };
  for (let i = 1; i <= count; i += 1) addWork(i, i * 10);
  db.close();
  return { artistId, roundId, baseTs };
}

test('118/119 两浏览文档各自冻结：后建的文档不撤销前一文档仍合法的分页', async () => {
  const srv = getServer();
  const { artistId, roundId, baseTs } = resetAndSeed(srv, 45);

  const tabOne = (await srv.request('GET', '/api/waterfall')).body;
  assert.equal(tabOne.items.length, 40);

  // 第一页签的冻结快照确定后，后台新增第 46 张——只有第二页签首次加载能看到它。
  const db = srv.openDb();
  const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(baseTs).lastInsertRowid);
  db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, 'Y', '46', 'available', NULL, 460)").run(workId);
  db.prepare("INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, created_at) VALUES (?, 'Y', '46', '800x600', NULL, ?)").run(workId, baseTs);
  db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at) VALUES (?, 'Y', ?, ?, 'released', ?)").run(roundId, workId, artistId, baseTs);
  db.close();

  const tabTwo = (await srv.request('GET', '/api/waterfall')).body;
  assert.notEqual(tabTwo.viewId, tabOne.viewId);

  const one = await srv.request('GET', seekQuery(tabOne.viewId, tabOne.version, 2));
  assert.equal(one.status, 200);
  assert.deepEqual({ page: one.body.page, count: one.body.items.length, viewId: one.body.viewId }, { page: 2, count: 5, viewId: tabOne.viewId });

  const two = await srv.request('GET', seekQuery(tabTwo.viewId, tabTwo.version, 2));
  assert.deepEqual({ page: two.body.page, count: two.body.items.length, viewId: two.body.viewId }, { page: 2, count: 6, viewId: tabTwo.viewId });

  // 第一页签主动刷新：只替换自己的快照（版本单调、成员更新），第二页签不受影响。
  const refreshed = await srv.request('POST', '/api/waterfall/refresh', { viewId: tabOne.viewId });
  assert.equal(refreshed.status, 200);
  assert.equal(refreshed.body.viewId, tabOne.viewId);
  assert.equal(refreshed.body.version, tabOne.version + 1);
  assert.equal(refreshed.body.items.length, 40);

  const oneNew = await srv.request('GET', seekQuery(tabOne.viewId, refreshed.body.version, 2));
  assert.equal(oneNew.body.items.length, 6);
  const twoStill = await srv.request('GET', seekQuery(tabTwo.viewId, tabTwo.version, 2));
  assert.equal(twoStill.status, 200);
  assert.equal(twoStill.body.items.length, 6);
});

test('122 同一文档刷新后旧版本 seek 仍 409；不存在的文档不静默新建', async () => {
  const srv = getServer();
  resetAndSeed(srv, 45);

  const head = (await srv.request('GET', '/api/waterfall')).body;
  const refreshed = (await srv.request('POST', '/api/waterfall/refresh', { viewId: head.viewId })).body;
  assert.equal(refreshed.version, head.version + 1);

  const stale = await srv.request('GET', seekQuery(head.viewId, head.version, 1));
  assert.deepEqual({ status: stale.status, error: stale.body.error }, { status: 409, error: 'stale_view' });

  const ghostRefresh = await srv.request('POST', '/api/waterfall/refresh', { viewId: 'wf-ghost' });
  assert.deepEqual({ status: ghostRefresh.status, error: ghostRefresh.body.error }, { status: 409, error: 'stale_view' });

  const alive = await srv.request('GET', seekQuery(refreshed.viewId, refreshed.version, 2));
  assert.equal(alive.status, 200);

  for (const body of [{}, { strict: null }]) {
    const noDoc = await srv.request('POST', '/api/waterfall/refresh', body);
    assert.equal(noDoc.status, 409);
    assert.equal(noDoc.body.error, 'stale_view');
    assert.equal(noDoc.body.viewId, undefined);
  }

  // 被拒请求不占 8 份文档配额：再建 7 份后原文档仍存活。
  for (let i = 0; i < 7; i += 1) await srv.request('GET', '/api/waterfall');
  const stillAlive = await srv.request('GET', seekQuery(refreshed.viewId, refreshed.version, 1));
  assert.equal(stillAlive.status, 200);

  // GET 只新建文档：带已有 viewId 也不挂回旧文档。
  const byGet = await srv.request('GET', `/api/waterfall?viewId=${encodeURIComponent(refreshed.viewId)}`);
  assert.equal(byGet.status, 200);
  assert.notEqual(byGet.body.viewId, refreshed.viewId);
  assert.equal(byGet.body.version, 1);
});
