import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../helpers/server-contract.mjs';

// GM-040/045/122：DPY 逐账号历史提供方未就位时，端点必须给出类型化 503，
// 且不留下任何 computation／target／账号结果／marker 行（不写伪事实）。
test('752 组合根未接账号提供方：mark 端点 503，且零落账', async (t) => {
  const srv = await startServer(t);
  const db = srv.openDb();
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare('INSERT INTO artist_selection (artist_id) VALUES (?)').run(artistId);
  db.prepare(
    "INSERT INTO account (artist_id, platform, account_uid, display_name) VALUES (?, 'P', 'u1', 'u1')",
  ).run(artistId);

  const res = await srv.request('POST', '/api/waterfall/dpy/mark', { anchorWorkId: 1, confirmed: true });
  assert.equal(res.status, 503);
  assert.equal(res.body.error, 'dpy_account_provider_unavailable');

  const count = (table) => db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n;
  assert.equal(count('dpy_computation'), 0);
  assert.equal(count('dpy_target'), 0);
  assert.equal(count('dpy_account_result'), 0);
  assert.equal(count('dpy_marker'), 0);
});
