// B12 M5 857（PF-029 / B12-DEBT-09）：暂缓提醒不影响抓取判断。
// 证据走真实进程启动与真实 SQLite：暂缓写入 source_reminder_snooze 后，
// 启动登记仍按 artist_fetch_scope 为同一画师建抓取任务；移出抓取集合后不再建任务。
import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../helpers/server-contract.mjs';

function seedArtistWithScope(db, { inScope }) {
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, '画师甲', 'current', 'manual')").run(artistId);
  db.prepare(
    "INSERT INTO account (artist_id, platform, account_uid, display_name, binding_origin, status) VALUES (?, 'Y', '202', 'Y:202', 'manual', 'active')",
  ).run(artistId);
  if (inScope) db.prepare('INSERT INTO artist_fetch_scope (artist_id) VALUES (?)').run(artistId);
  db.prepare('INSERT INTO artist_selection (artist_id) VALUES (?)').run(artistId);
  return artistId;
}

function queuedArtists(db) {
  return db.prepare('SELECT artist_id FROM crawl_task ORDER BY id').all().map((r) => r.artist_id);
}

test('857 暂缓提醒后同一画师仍在抓取面（真实启动登记建任务）', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-b12-857-' });
  const db = srv.openDb();
  const artistId = seedArtistWithScope(db, { inScope: true });
  db.prepare(
    "INSERT INTO source_reminder_snooze (artist_id, platform, snooze_count, until_at) VALUES (?, 'D', 1, ?)",
  ).run(artistId, 9_999_999_999_999);
  db.prepare('DELETE FROM crawl_task').run();
  db.prepare('DELETE FROM crawl_round').run();
  await srv.restart();

  const dbAfter = srv.openDb();
  assert.deepEqual(
    { ...dbAfter.prepare("SELECT snooze_count AS count, until_at AS until FROM source_reminder_snooze WHERE artist_id = ? AND platform = 'D'").get(artistId) },
    { count: 1, until: 9_999_999_999_999 },
  );
  const allTasks = dbAfter.prepare('SELECT artist_id, status FROM crawl_task ORDER BY id').all();
  assert.deepEqual(queuedArtists(dbAfter), [artistId], `allTasks=${JSON.stringify(allTasks)}`);
  assert.ok(dbAfter.prepare('SELECT 1 FROM artist_fetch_scope WHERE artist_id = ?').get(artistId));
});

test('857 抓取读面不是恒真：移出抓取集合后同一画师不再建任务', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-b12-857-neg-' });
  const db = srv.openDb();
  const artistId = seedArtistWithScope(db, { inScope: false });
  db.prepare('DELETE FROM crawl_task').run();
  db.prepare('DELETE FROM crawl_round').run();
  await srv.restart();

  const dbAfter = srv.openDb();
  assert.deepEqual(queuedArtists(dbAfter), []);
  assert.equal(dbAfter.prepare('SELECT 1 FROM artist_fetch_scope WHERE artist_id = ?').get(artistId) ?? null, null);
});
