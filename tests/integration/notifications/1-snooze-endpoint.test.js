// seq 1 服务端半区（黑盒进程版）：暂缓持久、到期后进下一档、入参校验、进入管理数据备份。
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { startNotificationServer, insertArtist } from './_blackbox.js';

const URL_PATH = '/api/notifications/snooze';
const rows = (db) => db.prepare('SELECT * FROM source_reminder_snooze').all();

test('B08-1 暂缓落库并跨重启；期内重复提交不推进，到期后按下一档', async (t) => {
  const srv = await startNotificationServer(t);
  const sse = await srv.openSse('/api/artist-panel/stream');
  const db1 = srv.openDb();
  const artistId = insertArtist(db1);

  const one = await srv.request('POST', URL_PATH, { artistId, platform: 'Y' });
  assert.equal(one.status, 200);
  assert.equal(one.body.count, 1);
  assert.ok(one.body.until > Date.now());
  assert.deepEqual((await srv.request('POST', URL_PATH, { artistId, platform: 'Y' })).body, one.body);
  await sse.waitEvent((e) => e.event === 'notifications-changed', 5000);
  sse.close();
  db1.close();

  await srv.restart();
  const db2 = srv.openDb();
  assert.deepEqual((await srv.request('POST', URL_PATH, { artistId, platform: 'Y' })).body, one.body);
  // 模拟到期：把 until_at 回拨到过去时刻，再提交应推进到下一档（count=2）。
  db2.prepare('UPDATE source_reminder_snooze SET until_at = ? WHERE artist_id = ? AND platform = ?').run(Date.now() - 1000, artistId, 'Y');
  const two = await srv.request('POST', URL_PATH, { artistId, platform: 'Y' });
  assert.equal(two.status, 200);
  assert.equal(two.body.count, 2);
  assert.ok(two.body.until > one.body.until);
  assert.equal(rows(db2).length, 1);
});

test('B08-1 非法画师、来源拒绝且不落库', async (t) => {
  const srv = await startNotificationServer(t);
  const db = srv.openDb();
  const artistId = insertArtist(db);
  assert.equal((await srv.request('POST', URL_PATH, { artistId: 0, platform: 'Y' })).status, 400);
  assert.equal((await srv.request('POST', URL_PATH, { artistId, platform: 'K' })).status, 400);
  assert.equal((await srv.request('POST', URL_PATH, { artistId: artistId + 1, platform: 'Y' })).status, 404);
  assert.deepEqual(rows(db), []);
});

test('B08-1 暂缓状态进入管理数据备份', async (t) => {
  const srv = await startNotificationServer(t);
  const db = srv.openDb();
  const artistId = insertArtist(db);
  assert.equal((await srv.request('POST', URL_PATH, { artistId, platform: 'D' })).status, 200);

  const backup = await srv.request('POST', '/api/backup/run', {});
  assert.equal(backup.status, 200);
  const backupFile = backup.body.file ?? path.join(srv.dataDir, 'backups', backup.body.name);
  const copy = new DatabaseSync(backupFile, { readOnly: true });
  try {
    assert.equal(rows(copy).length, 1);
  } finally {
    copy.close();
  }
});
