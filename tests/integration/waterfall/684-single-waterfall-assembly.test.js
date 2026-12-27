// B05 M5 r4c（R2-B08）：真实进程下瀑布流唯一装配——DPY marker 在 strict 模式下隐藏早于边界的作品并保留边界作品。
import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../helpers/server-contract.mjs';

test('684 瀑布流域只装配一次：真实服务中 marker 注入同一投影并在 strict 模式生效', async (t) => {
  const srv = await startServer(t);
  const db = srv.openDb();
  const baseTs = 1700000000000;
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, 'Marker684', 'current', 'manual')").run(artistId);
  db.prepare('INSERT INTO artist_selection (artist_id) VALUES (?)').run(artistId);
  const roundId = Number(
    db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('wf-684', 'incremental', 'closed', ?)")
      .run(baseTs).lastInsertRowid,
  );

  const seedWork = (pid, postedAt) => {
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
    return workId;
  };

  const older = seedWork('1', 50);
  const boundary = seedWork('2', 100);
  const visible = seedWork('3', 200);
  db.prepare('INSERT INTO dpy_marker (artist_id, platform, boundary_work_id, updated_at) VALUES (?, ?, ?, ?)')
    .run(artistId, 'Y', boundary, baseTs);
  db.close();

  const res = await srv.request('GET', '/api/waterfall?strict=strict');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.items.map((item) => item.workId), [boundary, visible]);
  assert.equal(res.body.items.some((item) => item.workId === older), false);
});
