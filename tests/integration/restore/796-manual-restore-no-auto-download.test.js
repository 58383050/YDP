// 796：仅标记并提供手动补回；读取清单不擅自启动新下载。
import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../helpers/server-contract.mjs';

test('796 读取无本地文件与待确认清单不创建任何下载任务，不自动启动下载', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-796-' });
  const db = srv.openDb();
  db.exec(`
    INSERT INTO artist (id, source_names, status) VALUES (1, '{}', 'confirmed');
    INSERT INTO artist_name (artist_id, name, kind, source) VALUES (1, '画师甲', 'current', 'manual');
    INSERT INTO artist_selection (artist_id) VALUES (1);
    INSERT INTO artist_fetch_scope (artist_id) VALUES (1);
    INSERT INTO work (id, created_at) VALUES (8602, 1);
    INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (8602, 'P', '8602', 'available', 'https://www.pixiv.net/artworks/8602', 1);
    INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, page_basis, created_at) VALUES (8602, 'P', '8602', '1000x1000', 'p0', 'pages_response', 1);
  `);
  const roundId = Number(db.prepare(
    "INSERT INTO crawl_round (batch_id, kind, status, started_at, ended_at) VALUES ('b-796', 'incremental', 'closed', 1, 2)",
  ).run().lastInsertRowid);
  db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, settlement, created_at) VALUES (?, 'P', 8602, 1, 'released', 'settled', 1)").run(roundId);
  db.close();

  const missing = await srv.request('GET', '/api/restore/missing');
  assert.equal(missing.status, 200);
  const pending = await srv.request('GET', '/api/restore/pending');
  assert.equal(pending.status, 200);

  const checkDb = srv.openDb({ readOnly: true });
  assert.equal(checkDb.prepare('SELECT COUNT(*) AS n FROM download_task').get().n, 0);
  assert.equal(checkDb.prepare('SELECT COUNT(*) AS n FROM download_deferred').get().n, 0);
});
