// 1035：无本地图片不自行统一判定缺失原因（不输出 missingKind 等原因字段），不强制自动补回。
import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../helpers/server-contract.mjs';

test('1035 清单只按 owned/present 事实出料，不判定缺失原因且不自动补回', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-1035-' });
  const db = srv.openDb();
  db.exec(`
    INSERT INTO artist (id, source_names, status) VALUES (1, '{}', 'confirmed');
    INSERT INTO artist_name (artist_id, name, kind, source) VALUES (1, '画师甲', 'current', 'manual');
    INSERT INTO artist_selection (artist_id) VALUES (1);
    INSERT INTO artist_fetch_scope (artist_id) VALUES (1);
    INSERT INTO work (id, created_at) VALUES (8611, 1), (8612, 1);
    INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES
      (8611, 'P', '8611', 'available', 'https://www.pixiv.net/artworks/8611', 1),
      (8612, 'P', '8612', 'available', 'https://www.pixiv.net/artworks/8612', 1);
    INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, page_basis, created_at) VALUES
      (8611, 'P', '8611', '1000x1000', 'p0', 'pages_response', 1),
      (8612, 'P', '8612', '1000x1000', 'p0', 'pages_response', 1);
    INSERT INTO local_file (artist_id, rel_path, present, owned) VALUES (1, '画师甲/8612 p0 画师甲.png', 0, 1);
  `);
  const roundId = Number(db.prepare(
    "INSERT INTO crawl_round (batch_id, kind, status, started_at, ended_at) VALUES ('b-1035', 'incremental', 'closed', 1, 2)",
  ).run().lastInsertRowid);
  db.prepare(`INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, settlement, created_at) VALUES
    (?, 'P', 8611, 1, 'released', 'settled', 1), (?, 'P', 8612, 1, 'released', 'settled', 1)`).run(roundId, roundId);
  db.close();

  const res = await srv.request('GET', '/api/restore/missing');
  assert.equal(res.status, 200, res.text);
  assert.equal(res.body.items.length, 2);
  assert.equal(res.text.includes('missingKind'), false);

  const checkDb = srv.openDb({ readOnly: true });
  assert.equal(checkDb.prepare('SELECT COUNT(*) AS n FROM download_task').get().n, 0);
});
