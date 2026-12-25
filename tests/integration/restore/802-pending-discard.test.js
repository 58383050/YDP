// 802：删除临时错误图，原作品不算补回成功，保留可后续处理状态；生产移除画师联动清理待确认。
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../helpers/server-contract.mjs';
import { NOT_IMAGE } from './_fixture.js';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { createLibraryServices } from '../../../src/server/library/routes.js';
import { createDownloadWiring } from '../../../src/server/wiring/download-domain.js';

test('802 删除临时错误图：只删待确认产物，原作品仍可后续处理，不算补回成功', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-802-' });
  const pendingDir = path.join(srv.dataDir, 'restore-pending');
  fs.mkdirSync(pendingDir, { recursive: true });
  const tempName = 'pending-8502.bin';
  fs.writeFileSync(path.join(pendingDir, tempName), NOT_IMAGE);

  const db = srv.openDb();
  db.exec(`
    INSERT INTO artist (id, source_names, status) VALUES (1, '{}', 'confirmed');
    INSERT INTO artist_name (artist_id, name, kind, source) VALUES (1, '画师甲', 'current', 'manual');
    INSERT INTO artist_selection (artist_id) VALUES (1);
    INSERT INTO artist_fetch_scope (artist_id) VALUES (1);
    INSERT INTO work (id, created_at) VALUES (8502, 1);
    INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (8502, 'P', '8502', 'available', 'https://www.pixiv.net/artworks/8502', 1);
    INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, page_basis, created_at) VALUES (8502, 'P', '8502', '1000x1000', 'p0', 'pages_response', 1);
  `);
  const roundId = Number(db.prepare(
    "INSERT INTO crawl_round (batch_id, kind, status, started_at, ended_at) VALUES ('b-802', 'incremental', 'closed', 1, 2)",
  ).run().lastInsertRowid);
  db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, settlement, created_at) VALUES (?, 'P', 8502, 1, 'released', 'settled', 1)").run(roundId);
  const taskId = Number(db.prepare(`
    INSERT INTO download_task (artist_id, work_id, page_key, page_index, url, ext, target_rel_path, status, run_epoch, created_at, updated_at)
    VALUES (1, 8502, 'p0', 0, 'https://i.pximg.net/8502.png', 'png', '画师甲/8502 p0 画师甲.png', 'aborted', 1, 1000, 1000)
  `).run().lastInsertRowid);
  const pendingId = Number(db.prepare(`
    INSERT INTO restore_pending (task_id, artist_id, work_id, page_key, target_rel_path, temp_path, reason, status)
    VALUES (?, 1, 8502, 'p0', '画师甲/8502 p0 画师甲.png', ?, 'download_not_image', 'pending')
  `).run(taskId, tempName).lastInsertRowid);
  db.close();

  const discardRes = await srv.request('POST', `/api/restore/pending/${pendingId}/discard`);
  assert.equal(discardRes.status, 200, discardRes.text);
  assert.deepEqual(fs.readdirSync(pendingDir), []);
  assert.deepEqual((await srv.request('GET', '/api/restore/pending')).body.items, []);

  const checkDb = srv.openDb({ readOnly: true });
  assert.equal(checkDb.prepare('SELECT COUNT(*) AS n FROM local_file WHERE artist_id = 1').get().n, 0, '不算补回成功');
  const missing = await srv.request('GET', '/api/restore/missing');
  assert.equal(missing.status, 200);
  assert.equal(missing.body.items.length, 1, '原作品仍在无本地文件清单中，保留可后续处理状态');

  const again = await srv.request('POST', '/api/restore/download', { items: [{ workId: 8502, pageKey: 'p0' }] });
  assert.equal(again.status, 200, again.text);
});

test('802 生产移除画师：经 library.removal 清理该画师待确认图片，不影响其他画师', async (t) => {
  const env = createWaterfallEnv(t);
  const first = env.seed.artist();
  const second = env.seed.artist();
  let download;
  const library = createLibraryServices({
    db: env.db,
    identityRepo: env.identityRepo,
    config: { libraryRoot: env.dir },
    schedule: () => {},
    download: { abortForArtist: (id) => download.abortForArtist(id) },
  });
  download = createDownloadWiring({
    db: env.db,
    dataDir: env.dir,
    library,
    identityRepo: env.identityRepo,
    waterfallOf: () => env.repository,
    clients: () => null,
    clock: env.clock,
  });
  const { pending } = download.restore;
  for (const artistId of [first, second]) {
    library.repo.upsertFolder({ artistId, relPath: `artist${artistId}` });
    pending.intake(
      { taskId: artistId, artistId, workId: artistId, pageKey: 'p0', tier: null, angle: 0, versionId: null, targetRelPath: `artist${artistId}/8601 p0 artist.png` },
      { bytes: NOT_IMAGE },
      'download_not_image',
    );
  }
  const removal = library.removal.removeArtist({ artistId: first, confirmed: true });
  assert.equal(removal.removed, true);
  assert.deepEqual(pending.list().map((r) => r.workId), [second]);
  assert.equal(fs.readdirSync(path.join(env.dir, 'restore-pending')).length, 1);
});
