// 653 R-18 严格/宽松筛选模式黑盒契约：严格参与 Y/P/D 历史边界，宽松只排除已下载。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../helpers/server-contract.mjs';

test('653 R-18 严格参与 Y/P/D 历史边界，宽松只排除已下载', async (t) => {
  // Keep both synthetic presence states stable while the startup scan runs.
  const srv = await startServer(t, { createLibraryRoot: false });
  const db = srv.openDb();
  const baseTs = 1700000000000;
  const addArtist = (name, selected) => {
    const id = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
    db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, ?, 'current', 'manual')").run(id, name);
    if (selected) db.prepare('INSERT INTO artist_selection (artist_id) VALUES (?)').run(id);
    return id;
  };
  const artistId = addArtist('R18Main', true);
  const soloArtistId = addArtist('R18Solo', false);
  const roundId = Number(
    db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('wf-653', 'incremental', 'closed', ?)")
      .run(baseTs).lastInsertRowid,
  );
  const seed = (source, sourcePid, postedAt, ownerId = artistId) => {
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
    ).run(roundId, source, workId, ownerId, baseTs);
    return { workId, versionId };
  };

  const seen = [];
  const visible = [];
  for (const source of ['Y', 'P', 'D']) {
    seen.push(seed(source, '1', 100).workId);
    const boundary = seed(source, '2', 200).workId;
    visible.push(boundary, seed(source, '3', 300).workId);
    db.prepare('INSERT INTO dpy_marker (artist_id, platform, boundary_work_id, updated_at) VALUES (?, ?, ?, ?)')
      .run(artistId, source, boundary, baseTs);
  }
  const crossListed = seed('Y', '4', 400).workId;
  db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (?, 'D', '4', 'available', 100)")
    .run(crossListed);
  seen.push(crossListed);
  const deleted = seed('Y', '5', 500);
  const present = seed('Y', '6', 500);
  for (const [entry, onDisk] of [[deleted, 0], [present, 1]]) {
    db.prepare('INSERT INTO local_file (artist_id, rel_path, present, owned, version_id) VALUES (?, ?, ?, 1, ?)')
      .run(artistId, `artist/${entry.workId}.jpg`, onDisk, entry.versionId);
  }

  const soloSeen = seed('Y', '10', 100, soloArtistId).workId;
  const soloBoundary = seed('Y', '11', 200, soloArtistId).workId;
  db.prepare('INSERT INTO dpy_marker (artist_id, platform, boundary_work_id, updated_at) VALUES (?, ?, ?, ?)')
    .run(soloArtistId, 'Y', soloBoundary, baseTs);
  const selection = db.prepare('SELECT artist_id FROM artist_selection ORDER BY artist_id').all().map((r) => r.artist_id);
  db.close();

  const ids = async (query) => {
    const res = await srv.request('GET', `/api/waterfall${query}`);
    assert.equal(res.status, 200);
    return new Set(res.body.items.map((card) => card.workId));
  };

  assert.deepEqual(await ids('?strict=strict'), new Set([...visible, deleted.workId]), '边界之前与在盘原图都隐藏，未被标为已看的已删除文件仍展示');
  assert.deepEqual(await ids('?strict=lenient'), new Set([...seen, ...visible]), '历史作品可见，已下载的在盘和已删除文件均隐藏');
  // HTTP 缺省不传 strict 时，服务端传 null（应用 DPY 历史边界但不启用下载状态过滤，与显式 lenient 语义有别）。
  assert.deepEqual(await ids(''), new Set([...visible, deleted.workId, present.workId]), 'HTTP 缺省模式应用边界并保留已下载作品');

  assert.deepEqual(selection, [artistId]);
  assert.deepEqual(await ids(`?strict=strict&artistId=${soloArtistId}`), new Set([soloBoundary]));
  assert.deepEqual(await ids(`?strict=lenient&artistId=${soloArtistId}`), new Set([soloSeen, soloBoundary]));
});
