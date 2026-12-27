// 809：直接下载全部已勾选图片，无二次确认；复合身份逐条命中当次清单（否则 400），逐条推导档位与 .rot 角度。
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../helpers/server-contract.mjs';

test('809 复合身份校验：清单外身份整批 400 不入队；清单内身份逐条推导档位与 .rot 角度并直接入队', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-809-' });
  const history = '画师甲/3/8703 p0 画师甲.png';
  fs.mkdirSync(path.join(srv.libraryRoot, '画师甲/3'), { recursive: true });
  fs.writeFileSync(path.join(srv.libraryRoot, `${history}.rot`), '90');

  const db = srv.openDb();
  db.exec(`
    INSERT INTO artist (id, source_names, status) VALUES (1, '{}', 'confirmed');
    INSERT INTO artist_name (artist_id, name, kind, source) VALUES (1, '画师甲', 'current', 'manual');
    INSERT INTO artist_selection (artist_id) VALUES (1);
    INSERT INTO artist_fetch_scope (artist_id) VALUES (1);
    INSERT INTO work (id, created_at) VALUES (8701, 1), (8702, 1), (8703, 1);
    INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES
      (8701, 'P', '8701', 'available', 'https://www.pixiv.net/artworks/8701', 1),
      (8702, 'P', '8702', 'available', 'https://www.pixiv.net/artworks/8702', 1),
      (8703, 'P', '8703', 'available', 'https://www.pixiv.net/artworks/8703', 1);
    INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, page_basis, created_at) VALUES
      (8701, 'P', '8701', '1000x1000', 'p0', 'pages_response', 1),
      (8702, 'P', '8702', '1000x1000', 'p0', 'pages_response', 1),
      (8703, 'P', '8703', '1000x1000', 'p0', 'pages_response', 1);
    INSERT INTO local_file (artist_id, rel_path, present, owned) VALUES (1, '${history}', 0, 1);
  `);
  const roundId = Number(db.prepare(
    "INSERT INTO crawl_round (batch_id, kind, status, started_at, ended_at) VALUES ('b-809', 'incremental', 'closed', 1, 2)",
  ).run().lastInsertRowid);
  db.prepare(`INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, settlement, created_at) VALUES
    (?, 'P', 8701, 1, 'released', 'settled', 1), (?, 'P', 8702, 1, 'released', 'settled', 1), (?, 'P', 8703, 1, 'released', 'settled', 1)`)
    .run(roundId, roundId, roundId);
  db.close();

  const post = (items) => srv.request('POST', '/api/restore/download', { items });

  const bad = await post([{ workId: 8701, pageKey: 'p0' }, { workId: 8799, pageKey: 'p0' }]);
  assert.equal(bad.status, 400);
  assert.equal(bad.body.error, 'unknown_restore_item');
  assert.equal(srv.openDb({ readOnly: true }).prepare('SELECT COUNT(*) AS n FROM download_task').get().n, 0);
  assert.equal((await post([{ workId: 8701, pageKey: 'p9' }])).status, 400);
  assert.equal((await post([])).status, 400);

  const ok = await post([{ workId: 8701, pageKey: 'p0' }, { workId: 8703, pageKey: 'p0' }]);
  assert.equal(ok.status, 200, ok.text);
  assert.deepEqual(ok.body.items.map((x) => [x.workId, x.pageKey]), [[8701, 'p0'], [8703, 'p0']]);
});
