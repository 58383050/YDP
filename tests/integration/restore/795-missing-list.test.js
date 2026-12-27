// 795：无本地文件清单读取面——按 owned/present 事实标记无本地文件项，保留编号/来源链接与可确定历史；
// 旧版已在盘而新版缺失时，recorded 仍为 true（真实瀑布流投影联动）。
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { startServer } from '../../helpers/server-contract.mjs';

const goodImage = () => sharp({ create: { width: 1800, height: 800, channels: 3, background: '#fff' } }).png().toBuffer();

function seedReleasedWork(db, { artistId = 1, workId, sourcePid, originUrl = `https://www.pixiv.net/artworks/${sourcePid}`, relPath = null, owned = null, present = null, versionId = null }) {
  db.prepare("INSERT OR IGNORE INTO artist (id, source_names, status) VALUES (?, '{}', 'confirmed')").run(artistId);
  db.prepare("INSERT OR IGNORE INTO artist_name (artist_id, name, kind, source) VALUES (?, '画师甲', 'current', 'manual')").run(artistId);
  db.prepare('INSERT OR IGNORE INTO artist_selection (artist_id) VALUES (?)').run(artistId);
  db.prepare('INSERT OR IGNORE INTO artist_fetch_scope (artist_id) VALUES (?)').run(artistId);
  db.prepare("INSERT OR IGNORE INTO crawl_round (batch_id, kind, status, started_at, ended_at) VALUES ('b-795', 'incremental', 'closed', 1, 2)").run();
  const roundId = db.prepare("SELECT id FROM crawl_round WHERE batch_id = 'b-795'").get().id;
  db.prepare('INSERT INTO work (id, created_at) VALUES (?, 1)').run(workId);
  db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, 'P', ?, 'available', ?, 1)")
    .run(workId, String(sourcePid), originUrl);
  const vRes = db.prepare("INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, page_basis, created_at) VALUES (?, 'P', ?, '1800x800', 'p0', 'pages_response', 1)")
    .run(workId, String(sourcePid));
  db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, settlement, created_at) VALUES (?, 'P', ?, ?, 'released', 'settled', 1)")
    .run(roundId, workId, artistId);
  if (relPath !== null) {
    db.prepare('INSERT INTO local_file (artist_id, rel_path, version_id, present, owned) VALUES (?, ?, ?, ?, ?)')
      .run(artistId, relPath, versionId ?? Number(vRes.lastInsertRowid), present, owned);
  }
  return Number(vRes.lastInsertRowid);
}

test('795 无本地文件清单保留编号/来源链接并按实际情况标记历史状态（无死字段）', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-795-list-' });
  const db = srv.openDb();
  seedReleasedWork(db, { workId: 8601, sourcePid: 8601, originUrl: 'https://www.pixiv.net/artworks/8201', relPath: '画师甲/8601 p0 画师甲.png', owned: 1, present: 1 });
  seedReleasedWork(db, { workId: 8602, sourcePid: 8602, originUrl: 'https://www.pixiv.net/artworks/8201' });
  seedReleasedWork(db, { workId: 8603, sourcePid: 8603, originUrl: 'https://www.pixiv.net/artworks/8201', relPath: '画师甲/3/8603 p0 画师甲.png', owned: 1, present: 0 });
  db.close();

  const res = await srv.request('GET', '/api/restore/missing');
  assert.equal(res.status, 200, res.text);
  const body = res.body;

  assert.deepEqual(body.items.map((i) => i.workId), [8602, 8603]);
  assert.deepEqual(Object.keys(body.items[0]).sort(), [
    'artistId', 'artistName', 'pageKey', 'recorded', 'sources', 'thumbnailVariants', 'workId',
  ]);
  assert.deepEqual(body.items.map((i) => i.recorded), [false, true]);
  assert.deepEqual(Object.keys(body.items[0].sources[0]).sort(), ['originUrl', 'source', 'sourcePid']);
  assert.equal(body.items[0].sources[0].originUrl, 'https://www.pixiv.net/artworks/8201');
});

test('795/804 真实瀑布流投影：存在旧版已知本地文件而新版缺失时 recorded 为 true', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-795-proj-' });
  const relPath = 'artist/8601 p0 artist.png';
  fs.mkdirSync(path.join(srv.libraryRoot, 'artist'), { recursive: true });
  fs.writeFileSync(path.join(srv.libraryRoot, relPath), await goodImage());

  const db = srv.openDb();
  const oldVersionId = seedReleasedWork(db, {
    workId: 8601,
    sourcePid: 8601,
    originUrl: 'https://www.pixiv.net/artworks/8601',
    relPath,
    owned: 1,
    present: 1,
  });
  db.prepare('UPDATE local_file SET version_id = ? WHERE rel_path = ?').run(oldVersionId, relPath);
  db.prepare("INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, page_basis, created_at) VALUES (8601, 'P', '8601', '1900x800', 'p0', 'pages_response', 10)").run();
  db.close();

  const res = await srv.request('GET', '/api/restore/missing');
  assert.equal(res.status, 200, res.text);
  const [missing] = res.body.items;
  assert.equal(missing.workId, 8601);
  assert.equal(missing.recorded, true);
});
