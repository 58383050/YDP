// B07 M3 seq 503 / F-07：缓存内容身份。
// 清单的档位名按「读得出」给出；字节被修复（同档重写）后档位名可以完全不变，
// 因此清单必须同时报告每档的内容身份 revision，卡片才能据此从优先档重新尝试。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { startServer } from '../../helpers/server-contract.mjs';

function writeCoverEntry(dataDir, { workId, artistId = 7, variant = 'thumb', bytes }) {
  const dir = path.join(dataDir, 'cover');
  fs.mkdirSync(dir, { recursive: true });
  const id = `${workId}_single${variant === 'thumb' ? '_thumb' : ''}`;
  const binPath = path.join(dir, `${id}.bin`);
  fs.writeFileSync(binPath, bytes);
  fs.writeFileSync(
    path.join(dir, `${id}.meta.json`),
    JSON.stringify({ workId, pageKey: null, artistId, variant, contentType: 'image/webp' }),
  );
  return binPath;
}

function seedWork(db) {
  db.exec(`
    INSERT INTO artist (id, source_names, status) VALUES (7, '{}', 'confirmed');
    INSERT INTO artist_name (artist_id, name, kind, source) VALUES (7, 'alice', 'current', 'manual');
    INSERT INTO artist_selection (artist_id) VALUES (7);
    INSERT INTO artist_fetch_scope (artist_id) VALUES (7);
    INSERT INTO work (id, created_at) VALUES (1, 1);
    INSERT INTO work_source (work_id, source, source_pid, status) VALUES (1, 'Y', '1', 'available');
    INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, created_at) VALUES (1, 'Y', '1', '1000x1000', NULL, 1);
  `);
  const roundId = Number(db.prepare(
    "INSERT INTO crawl_round (batch_id, kind, status, started_at, ended_at) VALUES ('b-rev', 'incremental', 'closed', 1, 2)",
  ).run().lastInsertRowid);
  db.prepare(
    "INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, settlement, created_at) VALUES (?, 'Y', 1, 7, 'released', 'settled', 1)",
  ).run(roundId);
}

async function listVariants(srv) {
  const res = await srv.request('GET', '/api/restore/missing');
  assert.equal(res.status, 200, res.text);
  return res.body.items[0].thumbnailVariants;
}

test('503/F-07 同档字节修复后清单 revision 变化、档位名不变', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-503-rev-' });
  const db = srv.openDb();
  seedWork(db);
  db.close();
  writeCoverEntry(srv.dataDir, { workId: 1, bytes: Buffer.from([4, 5, 6]) });

  const before = await listVariants(srv);
  assert.deepEqual(before.map((c) => c.variant), ['thumb']);
  assert.match(before[0].revision, /^\d+-[\d.]+$/, '清单必须报告缓存内容身份');

  // 修复同一档：字节换成等长新图并推进 mtime
  const binPath = writeCoverEntry(srv.dataDir, { workId: 1, bytes: Buffer.from([7, 8, 9]) });
  const later = new Date(Date.now() + 2000);
  fs.utimesSync(binPath, later, later);

  const repaired = await listVariants(srv);
  assert.deepEqual(repaired.map((c) => c.variant), ['thumb'], '修复不改变档位名');
  assert.notEqual(repaired[0].revision, before[0].revision, '同档字节修复后内容身份必须变化');

  const hit = await srv.request('GET', `/api/cover/1?localOnly=1&variant=thumb&rev=${encodeURIComponent(repaired[0].revision)}`);
  assert.equal(hit.status, 200);
  assert.deepEqual([...hit.buffer], [7, 8, 9], '修复后的字节确实可读出');
});

test('503/F-07 内容未变时 revision 稳定，不制造无谓重试', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-503-rev-stable-' });
  const db = srv.openDb();
  seedWork(db);
  db.close();
  writeCoverEntry(srv.dataDir, { workId: 1, bytes: Buffer.from([4]) });

  const first = await listVariants(srv);
  const second = await listVariants(srv);
  assert.deepEqual(second, first);
});
