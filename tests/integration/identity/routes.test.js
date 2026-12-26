// R18 / R13a：断言与产品事实解耦。定向验证人工绑定入口集合、并行绑定路径不存在、
// 字段有效性、origin 服务端指定、PATCH 分派与 seq 56 能力清单。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getApp = createSharedServer(before, after, { prefix: 'r275-id-routes-' });

function seedArtist(app, { status = 'pending_identity', name = null } = {}) {
  const db = app.openDb();
  const r = db.prepare('INSERT INTO artist (status) VALUES (?)').run(status);
  const artistId = Number(r.lastInsertRowid);
  if (name) {
    const nr = db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, ?, 'current', 'manual')").run(artistId, name);
    db.prepare('UPDATE artist SET source_names = ? WHERE id = ?').run(JSON.stringify({ y: Number(nr.lastInsertRowid) }), artistId);
  }
  db.close();
  return artistId;
}

function seedCandidate(app, { artistId, platform = 'p', accountUid, displayName = '', evidence = [{ kind: 'name_similarity' }] }) {
  const db = app.openDb();
  const r = db.prepare(
    "INSERT INTO binding_candidate (artist_id, platform, account_uid, display_name, evidence, status) VALUES (?, ?, ?, ?, ?, 'pending')",
  ).run(artistId, platform, accountUid, displayName, JSON.stringify(evidence));
  db.close();
  return Number(r.lastInsertRowid);
}

test('555 人工绑定入口恰为两处 HTTP 端点，平行绑定路径 0 命中', async () => {
  const app = getApp();
  for (const p of ['/api/bindings', '/api/links', '/api/merges', '/api/identify-requests', '/api/artists']) {
    const res = await app.request('POST', p, {});
    assert.equal(res.status, 404, `平行/禁止入口必须 404: ${p}`);
  }
  // 两处正式人工绑定入口均可达（缺参 400 / 未知 id 404 而非 404 路由不存在）
  const accMissing = await app.request('POST', '/api/accounts', {});
  assert.equal(accMissing.status, 400);
  const cnfMissing = await app.request('POST', '/api/binding-candidates/999999/confirm', {});
  assert.equal(cnfMissing.status, 404);
  assert.notEqual(cnfMissing.body?.error, 'not_found');
});

test('555 deny 独立建档不是第三条人工绑定入口', async () => {
  const app = getApp();
  const artistId = seedArtist(app);
  const cid = seedCandidate(app, { artistId, platform: 'p', accountUid: 'p-deny' });
  const denied = await app.request('POST', `/api/binding-candidates/${cid}/deny`, {
    createIndependentArtist: true,
  });
  assert.equal(denied.status, 200);
  assert.notEqual(denied.body.artistId, artistId);
  const db = app.openDb({ readOnly: true });
  const rows = db.prepare("SELECT * FROM account WHERE platform = 'p' AND account_uid = 'p-deny'").all();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].artist_id, denied.body.artistId);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM account WHERE artist_id = ?').get(artistId).n, 0);
  db.close();
});

test('555 服务端入口：来源管理添加账号与候选确认都写同一绑定路径', async () => {
  const app = getApp();
  const artistId = seedArtist(app);
  const created = await app.request('POST', '/api/accounts', {
    artistId, platform: 'p', accountUid: 'p-1', displayName: '甲',
  });
  assert.equal(created.status, 200);
  assert.equal(created.body.created, true);

  const cid = seedCandidate(app, { artistId, platform: 'p', accountUid: 'p-2' });
  const confirmed = await app.request('POST', `/api/binding-candidates/${cid}/confirm`);
  assert.equal(confirmed.status, 200);

  const db = app.openDb({ readOnly: true });
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM account WHERE artist_id = ?').get(artistId).n, 2);
  db.close();

  const conflicts = await app.request('GET', '/api/identity/conflicts');
  assert.equal(conflicts.status, 200);
  assert.ok(Array.isArray(conflicts.body.conflicts));

  const removed = await app.request('DELETE', `/api/accounts/${created.body.account.id}`);
  assert.equal(removed.status, 200);
  assert.equal(removed.body.removed, true);
});

test('555 缺字段 400 binding_fields_required；非法 JSON 400 invalid_json，不写库', async () => {
  const app = getApp();
  const db0 = app.openDb({ readOnly: true });
  const beforeCount = db0.prepare('SELECT COUNT(*) AS n FROM account').get().n;
  db0.close();

  const missing = await app.request('POST', '/api/accounts', { platform: 'p' });
  assert.equal(missing.status, 400);
  assert.equal(missing.body.error, 'binding_fields_required');

  const invalid = await app.request('POST', '/api/accounts', '{', { 'content-type': 'application/json' });
  assert.equal(invalid.status, 400);
  assert.equal(invalid.body.error, 'invalid_json');

  const db1 = app.openDb({ readOnly: true });
  assert.equal(db1.prepare('SELECT COUNT(*) AS n FROM account').get().n, beforeCount);
  db1.close();
});

test('555 POST /api/accounts 传 origin:auto 仍落 manual 且画师 confirmed', async () => {
  const app = getApp();
  const artistId = seedArtist(app);
  const created = await app.request('POST', '/api/accounts', {
    artistId, platform: 'p', accountUid: 'p-auto-try', displayName: '甲', origin: 'auto',
  });
  assert.equal(created.status, 200);
  assert.equal(created.body.created, true);
  const db = app.openDb({ readOnly: true });
  assert.equal(
    db.prepare("SELECT binding_origin FROM account WHERE platform = 'p' AND account_uid = 'p-auto-try'").get().binding_origin,
    'manual',
  );
  assert.equal(db.prepare('SELECT status FROM artist WHERE id = ?').get(artistId).status, 'confirmed');
  db.close();
});

test('555 PATCH 成功改名返回 200 并持久化；不存在账号返回 404', async () => {
  const app = getApp();
  const artistId = seedArtist(app, { status: 'confirmed' });
  const created = await app.request('POST', '/api/accounts', {
    artistId, platform: 'p', accountUid: 'p-patch', displayName: '甲',
  });
  const id = created.body.account.id;
  const ok = await app.request('PATCH', `/api/accounts/${id}`, { displayName: '乙' });
  assert.equal(ok.status, 200);
  const db = app.openDb({ readOnly: true });
  assert.equal(db.prepare('SELECT display_name FROM account WHERE id = ?').get(id).display_name, '乙');
  db.close();

  const missing = await app.request('PATCH', '/api/accounts/999999', { displayName: '乙' });
  assert.equal(missing.status, 404);
});

test('56 列表与身份管理仍存在：GET /api/artist-panel + PATCH/GET 能力', async () => {
  const app = getApp();
  const artistId = seedArtist(app, { status: 'confirmed', name: '甲56' });
  const created = await app.request('POST', '/api/accounts', {
    artistId, platform: 'p', accountUid: 'p-56', displayName: '甲56',
  });
  const id = created.body.account.id;
  const panel = await app.request('GET', '/api/artist-panel');
  assert.equal(panel.status, 200);
  const row = panel.body.artists.find((item) => item.artistId === artistId);
  assert.ok(row);
  assert.equal(row.status, 'confirmed');
  assert.ok(Array.isArray(row.accounts));
  assert.equal(row.accounts.length, 1);

  const renamed = await app.request('PATCH', `/api/accounts/${id}`, { displayName: '乙56' });
  assert.equal(renamed.status, 200);
  const pending = await app.request('PATCH', `/api/accounts/${id}`, { status: 'pending_archive' });
  assert.equal(pending.status, 200);
  const db = app.openDb({ readOnly: true });
  const acc = db.prepare('SELECT display_name, status FROM account WHERE id = ?').get(id);
  assert.equal(acc.display_name, '乙56');
  assert.equal(acc.status, 'pending_archive');
  db.close();

  const conflicts = await app.request('GET', '/api/identity/conflicts');
  assert.equal(conflicts.status, 200);
  assert.ok(Array.isArray(conflicts.body.conflicts));
});

test('555/R12 PATCH 无支持变更/混合变更/未知状态/归档未确认均按 400 返回', async () => {
  const app = getApp();
  const artistId = seedArtist(app, { status: 'confirmed' });
  const created = await app.request('POST', '/api/accounts', {
    artistId, platform: 'p', accountUid: 'p-neg',
  });
  const p = `/api/accounts/${created.body.account.id}`;

  for (const [body, expected] of [
    [{}, 'no_supported_change'],
    [{ status: 'active', displayName: '乙' }, 'ambiguous_account_change'],
    [{ status: 'bogus' }, 'no_supported_change'],
    [{ status: 'archived' }, 'archive_requires_confirmation'],
  ]) {
    const res = await app.request('PATCH', p, body);
    assert.equal(res.status, 400, JSON.stringify(body));
    assert.equal(res.body.error, expected, JSON.stringify(body));
  }
});
