// B05 M1 集成：已删除态、锚点保位、再访问日期回填、可用来源行与平台内 ID 序（主链走进程/HTTP/SQLite 黑盒契约）。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';
import { createWaterfallEnv } from './_waterfall-fixture.js';
import { fakeMoebooru } from '../platform/_fixture.js';
import { createMoebooruClient } from '../../../src/server/platform/adapters/yandere.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createBackfill } from '../../../src/server/platform/works/backfill.js';

const getServer = createSharedServer(before, after);

function resetDb(srv) {
  const db = srv.openDb();
  db.exec(
    'DELETE FROM similarity_pair; DELETE FROM similarity_cluster_member; DELETE FROM similarity_cluster; DELETE FROM similarity_round_page; DELETE FROM similarity_round;'
    + 'DELETE FROM local_file; DELETE FROM crawl_work; DELETE FROM work_version; DELETE FROM work_source;'
    + 'DELETE FROM work; DELETE FROM crawl_round; DELETE FROM artist_selection; DELETE FROM artist_name; DELETE FROM artist;',
  );
  const baseTs = 1700000000000;
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, 'ViewOrder', 'current', 'manual')").run(artistId);
  const roundId = Number(
    db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('vo-r1', 'incremental', 'closed', ?)")
      .run(baseTs).lastInsertRowid,
  );
  const addWork = (source, sourcePid, postedAt) => {
    const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(baseTs).lastInsertRowid);
    db.prepare(
      "INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, ?, ?, 'available', NULL, ?)",
    ).run(workId, source, String(sourcePid), postedAt);
    const versionId = Number(
      db.prepare(
        "INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, created_at) VALUES (?, ?, ?, '800x600', NULL, ?)",
      ).run(workId, source, String(sourcePid), baseTs).lastInsertRowid,
    );
    db.prepare(
      "INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at) VALUES (?, ?, ?, ?, 'released', ?)",
    ).run(roundId, source, workId, artistId, baseTs);
    return { workId, versionId };
  };
  return { db, artistId, addWork };
}

test('645 已删除态', async () => {
  const srv = getServer();
  const { db, artistId, addWork } = resetDb(srv);
  const w = addWork('Y', '77', 100);
  db.prepare('INSERT INTO local_file (artist_id, rel_path, present, owned, version_id) VALUES (?, ?, 0, 1, ?)')
    .run(artistId, 'artist/77 画师.jpg', w.versionId);
  db.close();

  const res = await srv.request('GET', `/api/waterfall?artistId=${artistId}`);
  assert.equal(res.status, 200);
  assert.equal(res.body.items.length, 1);
  assert.equal(res.body.items[0].present, 0);
  assert.equal(res.body.items[0].relPath, 'artist/77 画师.jpg');
});

test('650 后台更新保位', async () => {
  const srv = getServer();
  const { db, artistId, addWork } = resetDb(srv);
  const ids = [];
  for (let i = 1; i <= 45; i += 1) ids.push(addWork('Y', String(i), i * 10).workId);
  const anchorId = ids[41]; // 第 42 旧的作品（页 2）

  const head = (await srv.request('GET', `/api/waterfall?artistId=${artistId}&anchorWorkId=${anchorId}`)).body;
  assert.equal(head.page, 2);
  assert.deepEqual(head.items.map((c) => c.workId), ids.slice(40));
  assert.ok(head.items.some((c) => c.workId === anchorId));

  // 新增更旧作品在页 1 前部 → 锚点归属页如实回报，画面与页码同源
  addWork('Y', '999', 1);
  const rebuilt = (await srv.request('GET', `/api/waterfall?artistId=${artistId}&anchorWorkId=${anchorId}`)).body;
  assert.equal(rebuilt.page, 2);
  assert.deepEqual(rebuilt.anchor, { workId: anchorId, page: 2 });
  assert.deepEqual(rebuilt.items.map((c) => c.workId), ids.slice(39));

  // 锚点不在当前合法筛选视图内 → null
  assert.equal((await srv.request('GET', `/api/waterfall?artistId=${artistId}&anchorWorkId=12345`)).body.anchor, null);
  db.close();
});

// 说明：服务端未暴露指向任意本地 fakeMoebooru origin 的 backfill 触发接口，故保留内部链验证。
test('642 再访问回填真实上传日期（R01：revisited／versioned／无日期不清空）', async (t) => {
  const fake = await fakeMoebooru(t, {
    posts: [{ id: 31, md5: 'c1', tags: 'x', width: 10, height: 10, file_url: 'f', created_at: null }],
  });
  const env = createWaterfallEnv(t);
  const fetcher = () =>
    createRecordFetcher({
      login: { cookiesFor: () => '' },
      clients: () => createMoebooruClient({ origin: fake.origin }),
      pool: { run: async (_task, fn) => fn({ port: 0 }) },
    });
  const backfill = createBackfill(env.db, { now: env.clock });
  const row = () => env.db.prepare('SELECT posted_at FROM work_source WHERE source = ? AND source_pid = ?').get('Y', '31');
  await backfill.runBackfill('Y', () => fetcher().fetchAccountRecords('Y', 'uid'));
  assert.equal(row().posted_at, null);
  fake.state.posts = [{ id: 31, md5: 'c1', tags: 'x', width: 10, height: 10, file_url: 'f', created_at: 1700000100 }];
  const r1 = await backfill.runBackfill('Y', () => fetcher().fetchAccountRecords('Y', 'uid'));
  assert.equal(r1.revisited, 1);
  assert.equal(row().posted_at, 1700000100 * 1000);
  fake.state.posts = [{ id: 31, md5: 'c2', tags: 'x', width: 10, height: 10, file_url: 'f', created_at: 1700000200 }];
  const r2 = await backfill.runBackfill('Y', () => fetcher().fetchAccountRecords('Y', 'uid'));
  assert.equal(r2.versioned, 1);
  assert.equal(row().posted_at, 1700000200 * 1000);
  fake.state.posts = [{ id: 31, md5: 'c2', tags: 'x', width: 10, height: 10, file_url: 'f', created_at: null }];
  const r3 = await backfill.runBackfill('Y', () => fetcher().fetchAccountRecords('Y', 'uid'));
  assert.equal(r3.revisited, 1);
  assert.equal(row().posted_at, 1700000200 * 1000);
});

test('R02 展示来源取值消费可用来源行（失效行不污染日期/ID）', async () => {
  const srv = getServer();
  const { db, artistId, addWork } = resetDb(srv);
  const wA = addWork('Y', '11', 100).workId;
  db.prepare("UPDATE work_source SET status = 'unavailable_confirmed' WHERE work_id = ?").run(wA);
  db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, 'Y', '22', 'available', NULL, 50)")
    .run(wA);
  const wB = addWork('Y', '30', 60).workId;
  db.close();

  const { items } = (await srv.request('GET', `/api/waterfall?artistId=${artistId}`)).body;
  assert.deepEqual(items.map((c) => c.workId), [wA, wB]);
  assert.equal(items[0].sources.length, 2);
});

test('672 普通批次更新保位（整轮重排例外随 688/M5）', async () => {
  const srv = getServer();
  const { db, artistId, addWork } = resetDb(srv);
  const w1 = addWork('Y', '1', 100).workId;
  await srv.request('GET', `/api/waterfall?artistId=${artistId}&anchorWorkId=${w1}`);
  const w0 = addWork('Y', '0', 50).workId;
  db.close();

  const rebuilt = (await srv.request('GET', `/api/waterfall?artistId=${artistId}&anchorWorkId=${w1}`)).body;
  assert.deepEqual(rebuilt.items.map((c) => c.workId), [w0, w1]);
  assert.deepEqual(rebuilt.anchor, { workId: w1, page: 1 });
});

test('666 平台内ID序（入库顺序与平台ID序相反）', async () => {
  const srv = getServer();
  const { db, artistId, addWork } = resetDb(srv);
  const w900 = addWork('Y', '900', 100).workId;
  const w100 = addWork('Y', '100', 100).workId;
  db.close();

  const { items } = (await srv.request('GET', `/api/waterfall?artistId=${artistId}`)).body;
  assert.deepEqual(items.map((c) => c.workId), [w100, w900]);
  assert.deepEqual(items.map((c) => c.sources[0].sourcePid), ['100', '900']);
});
