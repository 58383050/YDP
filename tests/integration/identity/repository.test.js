// 身份域仓储与 HTTP 契约（543/544/545/546/547/551/553/556/557/558/559/561）。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getApp = createSharedServer(before, after, { prefix: 'r275-id-repo-' });

function seedArtist(app, status = 'pending_identity') {
  const db = app.openDb();
  const id = Number(db.prepare('INSERT INTO artist (status) VALUES (?)').run(status).lastInsertRowid);
  db.close();
  return id;
}

function getScope(app, artistId) {
  const db = app.openDb({ readOnly: true });
  const row = db.prepare('SELECT * FROM artist_fetch_scope WHERE artist_id = ?').get(artistId);
  db.close();
  return row ? { ...row } : null;
}

function getArtist(app, artistId) {
  const db = app.openDb({ readOnly: true });
  const row = db.prepare('SELECT * FROM artist WHERE id = ?').get(artistId);
  db.close();
  return row ? { ...row } : null;
}

function getAccount(app, accountId) {
  const db = app.openDb({ readOnly: true });
  const row = db.prepare('SELECT * FROM account WHERE id = ?').get(accountId);
  db.close();
  return row ? { ...row } : null;
}

test('543 绑定成功即进入抓取集合，勾选集合与抓取集合相互独立', async () => {
  const app = getApp();
  const artistId = seedArtist(app, 'confirmed');
  const bound = await app.request('POST', '/api/accounts', { artistId, platform: 'p', accountUid: 'p-543' });
  assert.equal(bound.status, 200);
  assert.notEqual(getScope(app, artistId), null);

  await app.request('POST', `/api/artists/${artistId}/selection`, { selected: true });
  let db = app.openDb({ readOnly: true });
  assert.ok(db.prepare('SELECT 1 FROM artist_selection WHERE artist_id = ?').get(artistId));
  db.close();
  await app.request('POST', `/api/artists/${artistId}/selection`, { selected: false });
  db = app.openDb({ readOnly: true });
  assert.equal(db.prepare('SELECT 1 FROM artist_selection WHERE artist_id = ?').get(artistId), undefined);
  db.close();
  assert.notEqual(getScope(app, artistId), null);
});

test('544/553 首次全量标记按账号维度建立，互不覆盖且无边界列', async () => {
  const app = getApp();
  const artistId = seedArtist(app, 'confirmed');
  const first = (await app.request('POST', '/api/accounts', { artistId, platform: 'p', accountUid: 'p-544-1' })).body.account;
  const second = (await app.request('POST', '/api/accounts', { artistId, platform: 'p', accountUid: 'p-544-2' })).body.account;
  assert.equal(getAccount(app, first.id).first_full_done, 0);
  assert.equal(getAccount(app, second.id).first_full_done, 0);

  const db = app.openDb();
  db.prepare('UPDATE account SET first_full_done = 1 WHERE id = ?').run(first.id);
  for (const table of ['artist', 'account', 'artist_fetch_scope']) {
    const names = db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
    assert.equal(names.filter((c) => /dpy|boundary|marker/i.test(c)).length, 0, table);
  }
  db.close();
  assert.equal(getAccount(app, first.id).first_full_done, 1);
  assert.equal(getAccount(app, second.id).first_full_done, 0);
});

test('545 新画师首次收录即登记 scope 行', async () => {
  const app = getApp();
  const artistId = seedArtist(app, 'pending_identity');
  await app.request('POST', '/api/accounts', { artistId, platform: 'p', accountUid: 'p-545' });
  const scope = getScope(app, artistId);
  assert.deepEqual(scope, { artist_id: artistId });
});

test('546 重新添加生成新画师记录，不复活旧记录', async () => {
  const app = getApp();
  const first = seedArtist(app, 'pending_identity');
  await app.request('POST', '/api/accounts', { artistId: first, platform: 'p', accountUid: 'p-546', displayName: '旧画师546' });
  const second = seedArtist(app, 'pending_identity');
  assert.notEqual(second, first);
  const db = app.openDb({ readOnly: true });
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM artist_name WHERE artist_id = ?').get(second).n, 0);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM account WHERE artist_id = ?').get(second).n, 0);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM account WHERE artist_id = ?').get(first).n, 1);
  db.close();
});

test('547 待识别画师不进抓取集合，候选确认前保持待识别，确认后转正常', async () => {
  const app = getApp();
  const artistId = seedArtist(app, 'pending_identity');
  assert.equal(getArtist(app, artistId).status, 'pending_identity');
  assert.equal(getScope(app, artistId), null);

  const idRes = await app.request('POST', '/api/identify', { artistId, platform: 'p', accountUid: 'p-547', displayName: '547' });
  assert.equal(idRes.status, 200);
  assert.equal(getArtist(app, artistId).status, 'pending_identity');
  assert.equal(getScope(app, artistId), null);

  const cid = idRes.body.candidates[0].candidateId;
  const conf = await app.request('POST', `/api/binding-candidates/${cid}/confirm`);
  assert.equal(conf.status, 200);
  assert.equal(getArtist(app, artistId).status, 'confirmed');
  assert.notEqual(getScope(app, artistId), null);
});

test('551 同一画师同一平台多账号并存且统一管理', async () => {
  const app = getApp();
  const artistId = seedArtist(app, 'confirmed');
  await app.request('POST', '/api/accounts', { artistId, platform: 'p', accountUid: 'p-551-1', displayName: 'P1' });
  await app.request('POST', '/api/accounts', { artistId, platform: 'p', accountUid: 'p-551-2', displayName: 'P2' });
  const panel = await app.request('GET', '/api/artist-panel');
  const row = panel.body.artists.find((item) => item.artistId === artistId);
  assert.equal(row.accounts.length, 2);
  assert.notEqual(getScope(app, artistId), null);
  const db = app.openDb();
  assert.throws(() => db.prepare("INSERT INTO account (artist_id, platform, account_uid) VALUES (?, 'p', 'p-551-1')").run(artistId));
  db.close();
});

test('556 平台账号改名不改绑定，旧名仍可检索', async () => {
  const app = getApp();
  const artistId = seedArtist(app, 'confirmed');
  const bound = (await app.request('POST', '/api/accounts', { artistId, platform: 'p', accountUid: 'p-556', displayName: '旧名556' })).body.account;
  const res = await app.request('PATCH', `/api/accounts/${bound.id}`, { displayName: '新名556' });
  assert.equal(res.status, 200);
  const acc = getAccount(app, bound.id);
  assert.equal(acc.account_uid, 'p-556');
  assert.equal(acc.artist_id, artistId);
  assert.equal(acc.display_name, '新名556');
  const search = await app.request('GET', '/api/artist-panel?q=' + encodeURIComponent('旧名556'));
  assert.ok(search.body.artists.some((r) => r.artistId === artistId));
});

test('557/558 永久注销待确认、归档需确认、无独立待确认/归档路由', async () => {
  const app = getApp();
  const artistId = seedArtist(app, 'confirmed');
  const bound = (await app.request('POST', '/api/accounts', { artistId, platform: 'p', accountUid: 'p-557' })).body.account;
  assert.equal((await app.request('PATCH', `/api/accounts/${bound.id}`, { status: 'pending_archive' })).status, 200);
  assert.equal(getAccount(app, bound.id).status, 'pending_archive');
  const row = (await app.request('GET', '/api/artist-panel')).body.artists.find((item) => item.artistId === artistId);
  assert.equal(row.pendingArchive, true);
  assert.equal(row.accounts[0].status, 'pending_archive');
  assert.equal((await app.request('GET', '/api/pending-archives')).status, 404);
  assert.equal((await app.request('GET', '/api/archive')).status, 404);

  const unconfirmed = await app.request('PATCH', `/api/accounts/${bound.id}`, { status: 'archived' });
  assert.equal(unconfirmed.status, 400);
  assert.equal(unconfirmed.body.error, 'archive_requires_confirmation');

  const confirmed = await app.request('PATCH', `/api/accounts/${bound.id}`, { status: 'archived', confirmArchive: true });
  assert.equal(confirmed.status, 200);
  assert.equal(getAccount(app, bound.id).status, 'archived');
  assert.equal(getArtist(app, artistId).status, 'pending_identity');
  assert.equal(getScope(app, artistId), null);

  // 561 恢复：回到 confirmed、纳入抓取、重置账号级全量标记、不重复加 scope
  const db = app.openDb();
  db.prepare('UPDATE account SET first_full_done = 1 WHERE id = ?').run(bound.id);
  db.close();
  const restored = await app.request('PATCH', `/api/accounts/${bound.id}`, { status: 'active' });
  assert.equal(restored.status, 200);
  assert.equal(getAccount(app, bound.id).status, 'active');
  assert.equal(getAccount(app, bound.id).first_full_done, 0);
  assert.equal(getArtist(app, artistId).status, 'confirmed');
  const db2 = app.openDb({ readOnly: true });
  assert.equal(db2.prepare('SELECT COUNT(*) AS n FROM artist_fetch_scope WHERE artist_id = ?').get(artistId).n, 1);
  db2.close();
});

test('解绑归零后回待识别且画师行保留', async () => {
  const app = getApp();
  const artistId = seedArtist(app, 'confirmed');
  const bound = (await app.request('POST', '/api/accounts', { artistId, platform: 'p', accountUid: 'p-unbind' })).body.account;
  assert.equal((await app.request('DELETE', `/api/accounts/${bound.id}`)).status, 200);
  assert.equal(getArtist(app, artistId).status, 'pending_identity');
  assert.equal(getScope(app, artistId), null);
  assert.notEqual(getArtist(app, artistId), null);
});
