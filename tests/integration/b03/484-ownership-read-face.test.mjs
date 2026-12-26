// 484（G-CAND-505）：画师另一账号独立核实 UID 后才允许画师级关联及合法继承。
// 生效归属读面按现行绑定读时派生（解除绑定即归零、不回写归属行）。黑盒 HTTP + SQLite 契约。
import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp, call, registerArtist, getAttribution } from '../attribution/_fixture.js';
import { receive, decide } from '../attribution/_decide-helpers.js';

test('484 生效归属读面：账号级继承读时派生，解除绑定后 boundAccounts 归零且不回写', async (t) => {
  const srv = await startApp(t);
  const db = srv.openDb();
  const artist = registerArtist(db);
  const { item } = await receive(srv, 'work_owner_pending', '58006', { evidence: [{ type: 'source', sourceId: 'y:58006' }] });
  const confirmed = await decide(srv, item.id, {
    verdict: 'confirm',
    payload: { mainArtistId: artist, participants: [artist] },
  });
  assert.equal(confirmed.status, 200);

  const accountItem = await receive(srv, 'account_ownership', 'u-58006');
  const bound = await decide(srv, accountItem.item.id, {
    verdict: 'confirm',
    payload: { artistId: artist, platform: 'p', accountUid: 'u-58006' },
  });
  assert.equal(bound.status, 200);
  const accountId = bound.body.decision.payload.accountId;

  const view = await call(srv, '/api/attribution/works/58006/ownership');
  assert.equal(view.status, 200);
  assert.equal(view.body.pid, 58006);
  assert.equal(view.body.mainArtist.artistId, artist);
  assert.equal(view.body.mainArtist.boundAccounts, 1);
  assert.equal(view.body.mainArtist.status, db.prepare('SELECT status FROM artist WHERE id = ?').get(artist).status);
  assert.deepEqual(view.body.participants.map((p) => p.artistId), [artist]);
  assert.equal(view.body.participants[0].boundAccounts, 1);
  assert.equal(view.body.pLinkState, 'none');

  // 经真实 HTTP 端点解除账号绑定 → 读面立即反映（继承读时派生，无需回写）
  const removed = await call(srv, `/api/accounts/${accountId}`, { method: 'DELETE' });
  assert.equal(removed.status, 200);
  assert.equal(removed.body.removed, true);

  const after = await call(srv, '/api/attribution/works/58006/ownership');
  assert.equal(after.status, 200);
  assert.equal(after.body.mainArtist.boundAccounts, 0);
  assert.equal(after.body.participants[0].boundAccounts, 0);
  assert.equal(getAttribution(db, 58006).mainArtistId, artist);
});

test('484 读面无归属行时如实为空，不编造主作者；非法 pid 返回 400', async (t) => {
  const srv = await startApp(t);
  const res = await call(srv, '/api/attribution/works/58999/ownership');
  assert.equal(res.status, 200);
  assert.equal(res.body.mainArtist, null);
  assert.deepEqual(res.body.participants, []);
  assert.equal(res.body.pLinkState, 'none');
  const bad = await call(srv, '/api/attribution/works/abc/ownership');
  assert.equal(bad.status, 400);
});
