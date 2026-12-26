// B07 M3 seq 503：localOnly=1 只读既有缓存，绝不生成或远程取图；有无缩略图不改变缺图判定。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { startServer } from '../../helpers/server-contract.mjs';

function writeCoverEntry(dataDir, { workId, pageKey = null, artistId = 7, variant = 'sample', contentType = 'image/webp', bytes }) {
  const dir = path.join(dataDir, 'cover');
  fs.mkdirSync(dir, { recursive: true });
  const pk = pageKey == null || pageKey === '' ? 'single' : `p_${String(pageKey).replace(/[^A-Za-z0-9._-]/g, '_')}`;
  const id = `${workId}_${pk}${variant === 'thumb' ? '_thumb' : ''}`;
  fs.writeFileSync(path.join(dir, `${id}.bin`), bytes);
  fs.writeFileSync(path.join(dir, `${id}.meta.json`), JSON.stringify({ workId, pageKey, artistId, variant, contentType }));
}

function seedWorks(db, workIds, { artistId = 7, downloadedIds = [] } = {}) {
  db.prepare("INSERT OR IGNORE INTO artist (id, source_names, status) VALUES (?, '{}', 'confirmed')").run(artistId);
  db.prepare("INSERT OR IGNORE INTO artist_name (artist_id, name, kind, source) VALUES (?, 'alice', 'current', 'manual')").run(artistId);
  db.prepare('INSERT OR IGNORE INTO artist_selection (artist_id) VALUES (?)').run(artistId);
  db.prepare('INSERT OR IGNORE INTO artist_fetch_scope (artist_id) VALUES (?)').run(artistId);
  const roundId = Number(db.prepare(
    "INSERT INTO crawl_round (batch_id, kind, status, started_at, ended_at) VALUES (?, 'incremental', 'closed', 1, 2)",
  ).run(`batch-${Date.now()}-${Math.random()}`).lastInsertRowid);
  for (const workId of workIds) {
    db.prepare('INSERT INTO work (id, created_at) VALUES (?, 1)').run(workId);
    db.prepare("INSERT INTO work_source (work_id, source, source_pid, status) VALUES (?, 'Y', ?, 'available')").run(workId, String(workId));
    db.prepare("INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, created_at) VALUES (?, 'Y', ?, '1000x1000', NULL, 1)").run(workId, String(workId));
    db.prepare(
      "INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, settlement, created_at) VALUES (?, 'Y', ?, ?, 'released', 'settled', 1)",
    ).run(roundId, workId, artistId);
    if (downloadedIds.includes(workId)) {
      db.prepare('INSERT INTO local_file (artist_id, rel_path, present, owned, version_id) VALUES (?, ?, 1, 1, (SELECT id FROM work_version WHERE work_id = ? LIMIT 1))')
        .run(artistId, `alice/${workId}.png`, workId);
    }
  }
}

test('503 localOnly=1 命中返回缓存字节；未命中 404；两种情况都不触发远程或生成', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-503-hit-' });
  const db = srv.openDb();
  seedWorks(db, [1, 2, 3], { downloadedIds: [3] });
  db.close();
  writeCoverEntry(srv.dataDir, { workId: 1, artistId: 7, bytes: Buffer.from([9, 8, 7]) });
  writeCoverEntry(srv.dataDir, { workId: 3, artistId: 7, bytes: Buffer.from([1]) });

  const hit = await srv.request('GET', '/api/cover/1?localOnly=1');
  assert.equal(hit.status, 200);
  assert.deepEqual([...hit.buffer], [9, 8, 7]);
  assert.equal((await srv.request('GET', '/api/cover/2?localOnly=1')).status, 404);
  assert.equal((await srv.request('GET', '/api/cover/1?localOnly=1&pageKey=p1')).status, 404, '不借其他页的图');
});

test('503 清单项带画师名与可读缓存变体；已下载作品不因缺图判定变化', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-503-list-' });
  const db = srv.openDb();
  seedWorks(db, [1, 2, 3], { downloadedIds: [3] });
  db.close();
  writeCoverEntry(srv.dataDir, { workId: 1, artistId: 7, bytes: Buffer.from([9, 8, 7]) });
  writeCoverEntry(srv.dataDir, { workId: 3, artistId: 7, bytes: Buffer.from([1]) });

  const res = await srv.request('GET', '/api/restore/missing');
  assert.equal(res.status, 200, res.text);
  assert.deepEqual(
    res.body.items.map((i) => [i.workId, i.artistName, i.thumbnailVariants.map((c) => c.variant), i.recorded]),
    [[1, 'alice', ['sample'], false], [2, 'alice', [], false]],
  );
});

test('503 补回清单报告瀑布流默认 thumb 变体，卡片同一参数只读命中', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-503-thumb-' });
  const db = srv.openDb();
  seedWorks(db, [1, 2]);
  db.close();
  writeCoverEntry(srv.dataDir, { workId: 1, artistId: 7, variant: 'thumb', bytes: Buffer.from([4, 5, 6]) });

  const res = await srv.request('GET', '/api/restore/missing');
  assert.equal(res.status, 200, res.text);
  assert.deepEqual(
    res.body.items.map((i) => [i.workId, i.thumbnailVariants.map((c) => c.variant)]),
    [[1, ['thumb']], [2, []]],
  );
  assert.match(res.body.items[0].thumbnailVariants[0].revision, /\d+-\d+/, '每档带缓存内容身份');

  const hit = await srv.request('GET', '/api/cover/1?localOnly=1&variant=thumb');
  assert.equal(hit.status, 200);
  assert.deepEqual([...hit.buffer], [4, 5, 6]);
  assert.equal((await srv.request('GET', '/api/cover/2?localOnly=1&variant=thumb')).status, 404);
});

test('503/F-07 损坏的优先档不得掩盖可读的样本档；两档都读不出才无图', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-503-f07-' });
  const db = srv.openDb();
  seedWorks(db, [1, 2]);
  db.close();
  writeCoverEntry(srv.dataDir, { workId: 1, artistId: 7, variant: 'thumb', bytes: Buffer.from([4, 5, 6]) });
  writeCoverEntry(srv.dataDir, { workId: 1, artistId: 7, variant: 'sample', bytes: Buffer.from([7, 8, 9]) });
  writeCoverEntry(srv.dataDir, { workId: 2, artistId: 7, variant: 'thumb', bytes: Buffer.from([1]) });
  writeCoverEntry(srv.dataDir, { workId: 2, artistId: 7, variant: 'sample', bytes: Buffer.from([2]) });
  fs.rmSync(path.join(srv.dataDir, 'cover', '1_single_thumb.meta.json'));
  fs.rmSync(path.join(srv.dataDir, 'cover', '2_single_thumb.meta.json'));
  fs.rmSync(path.join(srv.dataDir, 'cover', '2_single.meta.json'));

  const res = await srv.request('GET', '/api/restore/missing');
  assert.equal(res.status, 200, res.text);
  assert.deepEqual(
    res.body.items.map((i) => [i.workId, i.thumbnailVariants.map((c) => c.variant)]),
    [[1, ['sample']], [2, []]],
    '清单只报告真正读得出的变体，按 thumb → sample 顺序',
  );

  assert.equal((await srv.request('GET', '/api/cover/1?localOnly=1&variant=thumb')).status, 404, '损坏档读不出');
  const hit = await srv.request('GET', '/api/cover/1?localOnly=1&variant=sample');
  assert.equal(hit.status, 200);
  assert.deepEqual([...hit.buffer], [7, 8, 9], '样本档仍可显示');
  assert.equal((await srv.request('GET', '/api/cover/2?localOnly=1&variant=sample')).status, 404);
});

test('503/F-07 两档都可读时按瀑布流默认顺序报告', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-503-order-' });
  const db = srv.openDb();
  seedWorks(db, [1]);
  db.close();
  writeCoverEntry(srv.dataDir, { workId: 1, artistId: 7, variant: 'thumb', bytes: Buffer.from([4]) });
  writeCoverEntry(srv.dataDir, { workId: 1, artistId: 7, variant: 'sample', bytes: Buffer.from([5]) });

  const res = await srv.request('GET', '/api/restore/missing');
  assert.equal(res.status, 200, res.text);
  assert.deepEqual(res.body.items[0].thumbnailVariants.map((c) => c.variant), ['thumb', 'sample']);
});
