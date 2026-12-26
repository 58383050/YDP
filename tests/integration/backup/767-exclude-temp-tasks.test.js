// B07 M1 seq 767 (GM-156): 管理数据导出不包括尚未完成的抓取、下载等临时后台任务。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { startServer } from '../../helpers/server-contract.mjs';
import { seedManagedData } from './_backup-fixture.js';

test('767 排除 crawl_task/rescan/download_task/restore_pending 等临时任务表；只保留已发布 settled 作品与对应 closed 轮', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-bkp-767-' });
  const db = srv.openDb();
  const { artistId, workId, roundId } = seedManagedData(db, { now: 1_700_000_000_000, suffix: 'rel' });

  const openRound = Number(
    db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('batch_open', 'incremental', 'running', 1000)").run().lastInsertRowid,
  );
  const candWork = Number(db.prepare('INSERT INTO work (created_at) VALUES (2000)').run().lastInsertRowid);
  db.prepare(
    "INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, settlement, created_at) VALUES (?, 'P', ?, ?, 'candidate', 'pending_settle', 2000)",
  ).run(openRound, candWork, artistId);
  db.prepare("INSERT INTO crawl_participation (batch_id, artist_id, source, first_at) VALUES ('batch_open', ?, 'P', 1000)").run(artistId);
  db.prepare("INSERT INTO crawl_round_stat (round_id, taken_at, snapshot_json) VALUES (?, 1000, '{\"total\":0}')").run(openRound);

  const taskId = Number(
    db.prepare("INSERT INTO crawl_task (round_id, artist_id, status, created_at, updated_at) VALUES (?, ?, 'running', 1000, 1000)").run(openRound, artistId).lastInsertRowid,
  );
  db.prepare("INSERT INTO crawl_task_event (task_id, ts, kind) VALUES (?, 1000, 'failure')").run(taskId);
  db.prepare("INSERT INTO rescan_queue (artist_id, status, created_at, updated_at) VALUES (?, 'queued', 1000, 1000)").run(artistId);
  db.prepare(
    "INSERT INTO download_task (artist_id, work_id, page_index, url, ext, target_rel_path, status, run_epoch, created_at, updated_at) VALUES (?, ?, 0, 'https://x.invalid/1.jpg', 'jpg', 'a/1.jpg', 'running', 1, 1000, 1000)",
  ).run(artistId, workId);
  db.prepare("INSERT INTO download_deferred (work_id, page_key) VALUES (?, '')").run(workId);
  db.prepare(
    "INSERT INTO restore_pending (artist_id, work_id, target_rel_path, temp_path, reason) VALUES (?, ?, 'a/1.jpg', 'tmp/1', 'size_mismatch')",
  ).run(artistId, workId);
  db.prepare("INSERT INTO restore_batch_member (batch_id, work_id, page_key) VALUES ('rb1', ?, '')").run(workId);
  db.close();

  const res = await srv.request('POST', '/api/backup/run');
  assert.equal(res.status, 200, res.text);
  const bkp = new DatabaseSync(res.body.file, { readOnly: true });
  try {
    for (const tbl of ['crawl_task', 'crawl_task_event', 'rescan_queue', 'rescan_execution_round', 'download_task', 'download_deferred', 'restore_pending', 'restore_batch_member']) {
      assert.equal(bkp.prepare(`SELECT COUNT(*) AS n FROM ${tbl}`).get().n, 0, `${tbl} 必须排除（0 行）`);
    }

    const rounds = bkp.prepare('SELECT id, status FROM crawl_round').all();
    assert.deepEqual(rounds.map((r) => r.id), [roundId]);
    assert.equal(rounds[0].status, 'closed');

    const works = bkp.prepare('SELECT work_id, release_state, settlement FROM crawl_work').all();
    assert.deepEqual(works.map((w) => w.work_id), [workId]);
    assert.equal(works[0].release_state, 'released');
    assert.equal(works[0].settlement, 'settled');

    assert.equal(bkp.prepare('SELECT COUNT(*) AS n FROM crawl_participation').get().n, 1);
    assert.equal(bkp.prepare('SELECT COUNT(*) AS n FROM crawl_round_stat').get().n, 1);
  } finally {
    bkp.close();
  }
});
