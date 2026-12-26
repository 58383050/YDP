// seq 1 (G-CAND-01, 黑盒进程版): 画师缺失的主来源出「暂无来源」提醒；暂缓期内不出、到期重显。
import test from 'node:test';
import assert from 'node:assert/strict';
import { startNotificationServer, insertArtist, insertAccount } from './_blackbox.js';

const platformsOf = async (srv, artistId) =>
  (await srv.request('GET', `/api/notifications/source-reminders/${artistId}`)).body.items.map((item) => item.platform);

test('B08-1 缺失来源提醒：暂缓隐藏、到期重显、期间找到来源则不再提醒', async (t) => {
  const srv = await startNotificationServer(t);
  const db = srv.openDb();
  const artistId = insertArtist(db);
  insertAccount(db, { artistId, platform: 'P', accountUid: 'p1' });
  assert.deepEqual(await platformsOf(srv, artistId), ['Y', 'D']);

  assert.equal((await srv.request('POST', '/api/notifications/snooze', { artistId, platform: 'Y' })).status, 200);
  assert.equal((await srv.request('POST', '/api/notifications/snooze', { artistId, platform: 'D' })).status, 200);
  assert.deepEqual(await platformsOf(srv, artistId), []);

  const beforeExp = await srv.request('GET', `/api/notifications/source-reminders/${artistId}`);
  assert.deepEqual(beforeExp.body.items, []);
  assert.ok(beforeExp.body.nextDueInMs > 0);

  // 期间找到 D 来源，并模拟 Y/D 暂缓同时到期：仅缺失的 Y 重显。
  insertAccount(db, { artistId, platform: 'D', accountUid: 'd1' });
  db.prepare('UPDATE source_reminder_snooze SET until_at = ? WHERE artist_id = ?').run(Date.now() - 1000, artistId);
  assert.deepEqual(await platformsOf(srv, artistId), ['Y']);
  assert.equal((await srv.request('GET', `/api/notifications/source-reminders/${artistId}`)).body.nextDueInMs, null);
});

test('B08-1 已归档的来源账号视为已处理，不再制造提醒；未知画师 404', async (t) => {
  const srv = await startNotificationServer(t);
  const db = srv.openDb();
  const artistId = insertArtist(db);
  insertAccount(db, { artistId, platform: 'Y', accountUid: 'y1', status: 'archived' });
  assert.deepEqual(await platformsOf(srv, artistId), ['P', 'D']);
  assert.deepEqual(
    (await srv.request('GET', `/api/notifications/source-reminders/${artistId + 1}`)).body,
    { error: 'artist_not_found' },
  );
});
