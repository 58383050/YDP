// seq 1047 (G22): A06 数据面＝补回域真实待确认清单（黑盒进程重启版）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { startNotificationServer, getNotifications } from './_blackbox.js';

test('B08-1047 真实 restore_pending 行出 A06 卡并按件数计数，重启仍在', async (t) => {
  const srv = await startNotificationServer(t);
  assert.deepEqual((await getNotifications(srv)).cards, []);

  const db1 = srv.openDb();
  db1.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run();
  db1.prepare('INSERT INTO work (created_at) VALUES (1)').run();
  for (const page of ['p0', 'p1']) {
    db1.prepare(
      "INSERT INTO restore_pending (artist_id, work_id, page_key, target_rel_path, temp_path, reason) VALUES (1, 1, ?, 'a/1.jpg', 't', 'unreadable')",
    ).run(page);
  }
  const [card] = (await getNotifications(srv)).cards;
  assert.deepEqual([card.code, card.zone, card.count], ['A06', 'normal', 2]);
  db1.close();

  await srv.restart();
  const db2 = srv.openDb({ readOnly: true });
  assert.equal((await getNotifications(srv)).cards[0].count, 2);
  assert.equal(
    db2.prepare("SELECT COUNT(*) AS n FROM restore_pending WHERE status = 'pending'").get().n,
    2,
  );
});
