// seq 1054 (G30/N04): 重启真实服务进程后按真实任务与待办重建活动通知；不删改提供方业务数据；无通知持久表。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startNotificationServer, insertArtist, insertAccount, insertCrawlFailure, getNotifications,
} from './_blackbox.js';

test('B08-1054 重启后 GET 按活体事实重建出同一组卡，业务数据零删改', async (t) => {
  const srv = await startNotificationServer(t);
  const db1 = srv.openDb();
  const artistId = insertArtist(db1);
  insertAccount(db1, { artistId, platform: 'P', accountUid: 'u1', displayName: '甲', status: 'pending_archive' });
  const rec = await srv.request('POST', '/api/review/items', { kind: 'artist_label', subjectKey: 'tag-1' });
  assert.equal(rec.status, 200);
  const roundId = Number(
    db1.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('b1', 'incremental', 'open', 10)").run().lastInsertRowid,
  );
  insertCrawlFailure(db1, { roundId, artistId, at: 30, reason: 'timeout', type: 'fetch', status: 'failed_terminal' });

  const snapshot = (db) =>
    ['account', 'review_item', 'crawl_task'].map((table) => db.prepare(`SELECT * FROM ${table} ORDER BY id`).all());
  const before = await getNotifications(srv);
  assert.deepEqual(before.cards.map((card) => card.code).sort(), ['A03', 'B04', 'S10-2']);
  const data = snapshot(db1);
  db1.close();

  await srv.restart();
  const db2 = srv.openDb({ readOnly: true });
  const after = await getNotifications(srv);
  assert.notEqual(after.runId, before.runId);
  assert.deepEqual(after.cards, before.cards);
  assert.deepEqual(snapshot(db2), data);
  const tables = db2.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all();
  assert.deepEqual(tables.filter((row) => /notification/i.test(row.name)), []);
});
