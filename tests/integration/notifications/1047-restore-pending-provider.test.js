// seq 1047 (G22): A06 数据面＝补回域真实待确认清单；读取通知不批准、不删除待审项。
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createPendingRestore } from '../../../src/server/restore/pending.js';
import { notificationEnv } from './_fixture.js';

test('B08-1047 真实 restore_pending 行出 A06 卡并按件数计数，重启仍在', async (t) => {
  const env = notificationEnv(t);
  // 补回域真实读面；list() 只读库，不触发下载、写盘或发布。
  const downloadOf = (db) => ({
    restore: { pending: createPendingRestore({ db, pendingDir: path.join(env.dir, 'pending') }) },
    panel: () => ({ running: [] }),
  });
  const first = await env.boot({ downloadOf });
  assert.deepEqual((await first.get('/api/notifications')).cards, []);

  first.db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run();
  first.db.prepare('INSERT INTO work (created_at) VALUES (1)').run();
  for (const page of ['p0', 'p1']) {
    first.db.prepare(
      "INSERT INTO restore_pending (artist_id, work_id, page_key, target_rel_path, temp_path, reason) VALUES (1, 1, ?, 'a/1.jpg', 't', 'unreadable')",
    ).run(page);
  }
  const [card] = (await first.get('/api/notifications')).cards;
  assert.deepEqual([card.code, card.zone, card.count], ['A06', 'normal', 2]);
  first.db.close();

  const second = await env.boot({ downloadOf });
  assert.equal((await second.get('/api/notifications')).cards[0].count, 2);
  assert.equal(
    second.db.prepare("SELECT COUNT(*) AS n FROM restore_pending WHERE status = 'pending'").get().n,
    2,
  );
});

test('B08-1047 补回提供方未装配时零 A06 卡', async (t) => {
  const { get } = await notificationEnv(t).boot();
  assert.deepEqual((await get('/api/notifications')).cards, []);
});
