// seq 875：首屏可见区域先行填充，后续页在同一快照版本上补齐（进程/HTTP/SQLite 黑盒契约测试）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../helpers/server-contract.mjs';

const PAGE_SIZE = 40;

test('875 首屏可见区域先行填充：同一次出料先给可见窗口，后续页在同一快照版本补齐', async (t) => {
  const srv = await startServer(t);
  const db = srv.openDb();
  const baseTs = 1700000000000;
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, 'Fill875', 'current', 'manual')").run(artistId);
  db.prepare('INSERT INTO artist_selection (artist_id) VALUES (?)').run(artistId);
  const roundId = Number(
    db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('b12-875', 'incremental', 'closed', ?)")
      .run(baseTs).lastInsertRowid,
  );

  const workIds = [];
  for (let i = 1; i <= PAGE_SIZE + 1; i += 1) {
    const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(baseTs).lastInsertRowid);
    db.prepare(
      'INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, ?, ?, ?, ?, ?)',
    ).run(workId, 'Y', String(i), 'available', null, baseTs + i);
    db.prepare(
      'INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    ).run(workId, 'Y', String(i), '800x600', null, baseTs);
    db.prepare(
      "INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at) VALUES (?, 'Y', ?, ?, 'released', ?)",
    ).run(roundId, workId, artistId, baseTs);
    workIds.push(workId);
  }
  db.close();

  const res = await srv.request('GET', '/api/waterfall');
  assert.equal(res.status, 200);
  const body = res.body;
  assert.equal(body.items.length, PAGE_SIZE, '首屏只填可见容量，真实卡片来自已发布库');
  assert.deepEqual(body.items.map((card) => card.workId), workIds.slice(0, PAGE_SIZE));
  assert.deepEqual(
    { page: body.page, pageCount: body.pageCount, version: body.version },
    { page: 1, pageCount: 2, version: 1 },
  );

  const nextRes = await srv.request(
    'GET',
    `/api/waterfall/page?viewId=${encodeURIComponent(body.viewId)}&version=${body.version}&page=2`,
  );
  assert.equal(nextRes.status, 200);
  assert.deepEqual(nextRes.body.items.map((card) => card.workId), workIds.slice(PAGE_SIZE));
  assert.equal(nextRes.body.page, 2, '后续页在同一次快照版本上补齐');
});
