// seq 1006 / G-CAND-128：真实同一报错对象跑通左右两个入口（黑盒进程契约，零 src/server 与 src/web 导入）——
//   左侧 GET /api/artist-panel 行记录任务与右侧 GET /api/notifications B04 卡必须指向同一条 crawl_task。
import test from 'node:test';
import { waitForStartupRound } from '../../helpers/startup-round.mjs';
import assert from 'node:assert/strict';
import { startServer } from '../../helpers/server-contract.mjs';

const NOW = 1_700_000_000_000;

function seedArtist(db, id, name = '画师甲') {
  db.prepare("INSERT INTO artist (id, status) VALUES (?, 'confirmed')").run(id);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, ?, 'current', 'manual')").run(id, name);
}

function seedRescanFailure(db, {
  artistId,
  batchId,
  status = 'failed_terminal',
  detail = { type: 'fetch', reason: 'timeout' },
  tsOffset = 0,
}) {
  const queueId = Number(
    db.prepare("INSERT INTO rescan_queue (artist_id, status, created_at, updated_at) VALUES (?, 'failed_retryable', ?, ?)").run(artistId, NOW + tsOffset, NOW + tsOffset).lastInsertRowid,
  );
  const roundId = Number(
    db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES (?, 'full-rescan', 'open', ?)").run(batchId, NOW + tsOffset).lastInsertRowid,
  );
  db.prepare('INSERT INTO rescan_execution_round (rescan_id, round_id) VALUES (?, ?)').run(queueId, roundId);
  const taskId = Number(
    db.prepare("INSERT INTO crawl_task (round_id, artist_id, tier, scope, status, fail_count, created_at, updated_at) VALUES (?, ?, 1, 'full_history', ?, 1, ?, ?)").run(roundId, artistId, status, NOW + tsOffset + 20, NOW + tsOffset + 30).lastInsertRowid,
  );
  db.prepare("INSERT INTO crawl_task_event (task_id, ts, kind, detail_json) VALUES (?, ?, 'failure', ?)").run(taskId, NOW + tsOffset + 30, JSON.stringify(detail));
  return { queueId, roundId, taskId };
}

test('1006 终态失败任务经真实面板与通知端点出同一 taskId', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-1006-' });
  await waitForStartupRound(t, srv);
  const db = srv.openDb();
  seedArtist(db, 1, '画师甲');
  const { queueId, taskId } = seedRescanFailure(db, {
    artistId: 1,
    batchId: 'rescan-terminal',
    status: 'failed_terminal',
    detail: { type: 'fetch', reason: 'timeout' },
  });

  const panel = await srv.request('GET', '/api/artist-panel');
  assert.equal(panel.status, 200);
  const row = panel.body.artists.find((a) => a.artistId === 1);
  assert.deepEqual(row.tasks, [{ id: taskId, queueId, state: 'failed', errorEntry: true, errorCount: 1 }]);

  const notif = await srv.request('GET', '/api/notifications');
  assert.equal(notif.status, 200);
  const card = notif.body.cards.find((entry) => entry.code === 'B04');
  assert.ok(card, '终态失败任务必须有 B04 卡');
  assert.deepEqual(card.target, { kind: 'crawl-failure', taskId });
  assert.equal(card.state, 'failed_terminal');
});

test('1006/F-01 可重试失败任务：左右同一 taskId；画师移除后不再出卡', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-1006-' });
  await waitForStartupRound(t, srv);
  const db = srv.openDb();
  seedArtist(db, 1, '画师甲');
  const { queueId, taskId } = seedRescanFailure(db, {
    artistId: 1,
    batchId: 'rescan-retryable',
    status: 'failed_retryable',
    detail: { type: 'fetch', reason: 'source_unreachable' },
  });

  const panel = await srv.request('GET', '/api/artist-panel');
  assert.equal(panel.status, 200);
  const row = panel.body.artists.find((a) => a.artistId === 1);
  assert.deepEqual(row.tasks, [{ id: taskId, queueId, state: 'failed', errorEntry: true, errorCount: 1 }]);

  const notif = await srv.request('GET', '/api/notifications');
  assert.equal(notif.status, 200);
  const card = notif.body.cards.find((entry) => entry.code === 'B04');
  assert.ok(card, '真实失败必须出 B04 卡');
  assert.deepEqual(card.target, { kind: 'crawl-failure', taskId });

  // 模拟画师移除（任务终止且画师不再在册）
  db.prepare("UPDATE crawl_task SET status = 'failed_terminal' WHERE id = ?").run(taskId);
  db.prepare('DELETE FROM artist WHERE id = 1').run();
  const afterPanel = await srv.request('GET', '/api/artist-panel');
  assert.equal(afterPanel.body.artists.find((a) => a.artistId === 1), undefined);
  const afterNotif = await srv.request('GET', '/api/notifications');
  assert.equal(afterNotif.body.cards.find((e) => e.code === 'B04'), undefined);
});

test('1006/F-01 同画师同类型更新的失败任务：左右同一目标，旧行 errorEntry=false', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-1006-' });
  await waitForStartupRound(t, srv);
  const db = srv.openDb();
  seedArtist(db, 1, '画师甲');
  const { queueId, taskId: oldTaskId } = seedRescanFailure(db, {
    artistId: 1,
    batchId: 'rescan-old',
    status: 'failed_retryable',
    detail: { type: 'fetch', reason: 'source_unreachable' },
    tsOffset: 0,
  });

  // 同一画师同一失败类型出现更新的增量任务失败。
  const incRoundId = Number(
    db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('inc-new', 'incremental', 'open', ?)").run(NOW + 1000).lastInsertRowid,
  );
  const newTaskId = Number(
    db.prepare("INSERT INTO crawl_task (round_id, artist_id, tier, scope, status, fail_count, created_at, updated_at) VALUES (?, 1, 1, 'incremental', 'failed_retryable', 1, ?, ?)").run(incRoundId, NOW + 1020, NOW + 1030).lastInsertRowid,
  );
  db.prepare("INSERT INTO crawl_task_event (task_id, ts, kind, detail_json) VALUES (?, ?, 'failure', ?)").run(newTaskId, NOW + 1030, JSON.stringify({ type: 'fetch', reason: 'source_unreachable' }));

  const panel = await srv.request('GET', '/api/artist-panel');
  const [oldRow] = panel.body.artists.find((a) => a.artistId === 1).tasks;
  assert.equal(oldRow.id, oldTaskId);
  assert.equal(oldRow.queueId, queueId);
  assert.equal(oldRow.state, 'failed');
  assert.equal(oldRow.errorEntry, false, '旧失败任务已不是当前报错目标');

  const notif = await srv.request('GET', '/api/notifications');
  const card = notif.body.cards.find((entry) => entry.code === 'B04');
  assert.ok(card);
  assert.equal(card.count, 2, '同画师同类型失败合并为一张卡');
  assert.deepEqual(card.target, { kind: 'crawl-failure', taskId: newTaskId });
});

test('1006/F-01 未知类型（detail.type=null）的真实失败：左右同一目标', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-1006-' });
  await waitForStartupRound(t, srv);
  const db = srv.openDb();
  seedArtist(db, 1, '画师甲');
  const { queueId, taskId } = seedRescanFailure(db, {
    artistId: 1,
    batchId: 'rescan-unknown',
    status: 'failed_retryable',
    detail: { type: null, reason: 'unexpected' },
  });

  const panel = await srv.request('GET', '/api/artist-panel');
  const row = panel.body.artists.find((a) => a.artistId === 1);
  assert.deepEqual(row.tasks, [{ id: taskId, queueId, state: 'failed', errorEntry: true, errorCount: 1 }]);

  const notif = await srv.request('GET', '/api/notifications');
  const card = notif.body.cards.find((entry) => entry.code === 'B04');
  assert.ok(card);
  assert.deepEqual(card.target, { kind: 'crawl-failure', taskId });
});
