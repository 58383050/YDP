// seq 861：不提供重复的“新一轮查新”入口，历史全量重扫仍可用（进程/HTTP 黑盒契约测试）。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after);

test('861 不提供重复的“新一轮查新”入口，历史全量重扫仍可用', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, 'Rescan861', 'current', 'manual')").run(artistId);
  db.prepare('INSERT INTO artist_fetch_scope (artist_id) VALUES (?)').run(artistId);
  db.close();

  // 不得存在新一轮查新/重算路由。
  assert.equal((await srv.request('POST', '/api/crawl/new-round', {})).status, 404);
  assert.equal((await srv.request('POST', '/api/crawl/new_round', {})).status, 404);
  assert.equal((await srv.request('POST', '/api/crawl/recompute', {})).status, 404);

  // 历史全量重扫 POST /api/crawl/rescan 仍可用。
  const rescan = await srv.request('POST', '/api/crawl/rescan', { artistId });
  assert.equal(rescan.status, 200);
  assert.equal(rescan.body.queued, true);
  assert.ok(rescan.body.entryId > 0);
});
