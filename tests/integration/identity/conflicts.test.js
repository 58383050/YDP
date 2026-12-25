// 58：身份冲突只读检测契约（HTTP GET /api/identity/conflicts + SQLite 存量双绑定场景）。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const CONFLICT_EVIDENCE = [{ kind: 'homepage_link', url: 'https://example.test/1' }];
const getApp = createSharedServer(before, after, { prefix: 'r275-id-conflicts-' });

function seedArtist(app, status = 'confirmed') {
  const db = app.openDb();
  const id = Number(db.prepare('INSERT INTO artist (status) VALUES (?)').run(status).lastInsertRowid);
  db.close();
  return id;
}

function seedAccount(app, { artistId, platform, accountUid, displayName = '', origin = 'manual', evidence = [] }) {
  const db = app.openDb();
  const id = Number(db.prepare(
    "INSERT INTO account (artist_id, platform, account_uid, display_name, status, binding_origin, binding_evidence) VALUES (?, ?, ?, ?, 'active', ?, ?)",
  ).run(artistId, platform, accountUid, displayName, origin, JSON.stringify(evidence)).lastInsertRowid);
  db.close();
  return id;
}

function snapshot(app) {
  const db = app.openDb({ readOnly: true });
  const rows = db.prepare('SELECT id, artist_id, platform, account_uid, display_name, status, binding_origin FROM account ORDER BY id').all();
  const ev = db.prepare('SELECT COUNT(*) AS n FROM identity_event').get().n;
  db.close();
  return { rows: rows.map((r) => ({ ...r })), ev };
}

function cleanAccounts(app) {
  const db = app.openDb();
  db.exec('DELETE FROM account; DELETE FROM identity_event; DELETE FROM artist_fetch_scope; DELETE FROM artist;');
  db.close();
}

test('58 同平台同账号 ID 挂多画师产生只读冲突；不同平台同名/同画师多账号不触发', async () => {
  const app = getApp();
  cleanAccounts(app);
  const first = seedArtist(app);
  const second = seedArtist(app);
  seedAccount(app, { artistId: first, platform: 'p', accountUid: 'u-1', displayName: '同名账号', evidence: CONFLICT_EVIDENCE });
  seedAccount(app, { artistId: second, platform: 'p', accountUid: 'u-1', displayName: '同名账号' });

  const beforeSnap = snapshot(app);
  const res = await app.request('GET', '/api/identity/conflicts');
  assert.equal(res.status, 200);
  const conflicts = res.body.conflicts;
  assert.equal(conflicts.length, 1);
  assert.equal(conflicts[0].platform, 'p');
  assert.equal(conflicts[0].accountUid, 'u-1');
  assert.deepEqual(conflicts[0].artists.map((a) => a.artistId).sort((a, b) => a - b), [first, second].sort((a, b) => a - b));
  assert.equal(conflicts[0].evidence.length, 2);
  assert.deepEqual(conflicts[0].evidence.flatMap((i) => i.evidenceItems).filter((e) => e.kind === 'homepage_link'), CONFLICT_EVIDENCE);
  assert.equal(conflicts[0].evidence.filter((i) => i.evidenceItems.length === 0).length, 1);
  assert.deepEqual(snapshot(app), beforeSnap, '冲突检测必须严格只读');

  // 不同平台同名与同画师同平台多账号不新增冲突
  seedAccount(app, { artistId: first, platform: 'y', accountUid: 'u-1', displayName: '同名账号' });
  seedAccount(app, { artistId: first, platform: 'p', accountUid: 'u-2', displayName: '同名账号' });
  assert.equal((await app.request('GET', '/api/identity/conflicts')).body.conflicts.length, 1);
});

test('58 真实样本同平台同名不同 UID 不产生冲突', async () => {
  const app = getApp();
  cleanAccounts(app);
  const first = seedArtist(app);
  const second = seedArtist(app);
  seedAccount(app, { artistId: first, platform: 'p', accountUid: 'uid-a', displayName: '同名' });
  seedAccount(app, { artistId: second, platform: 'p', accountUid: 'uid-b', displayName: '同名' });
  assert.equal((await app.request('GET', '/api/identity/conflicts')).body.conflicts.length, 0);
});

test('58 两个冲突键同时存在时返回两组且互不吞并', async () => {
  const app = getApp();
  cleanAccounts(app);
  const a = seedArtist(app);
  const b = seedArtist(app);
  for (const uid of ['k-1', 'k-2']) {
    seedAccount(app, { artistId: a, platform: 'p', accountUid: uid });
    seedAccount(app, { artistId: b, platform: 'p', accountUid: uid });
  }
  const conflicts = (await app.request('GET', '/api/identity/conflicts')).body.conflicts;
  assert.equal(conflicts.length, 2);
  for (const c of conflicts) {
    assert.equal(c.platform, 'p');
    assert.ok(['k-1', 'k-2'].includes(c.accountUid));
    assert.equal(c.artists.length, 2);
    assert.equal(c.evidence.length, 2);
  }
});

test('58 改判撞 UNIQUE 回滚、改判到第三画师保持冲突、解绑与归档解除冲突', async () => {
  const app = getApp();
  cleanAccounts(app);
  const first = seedArtist(app);
  const second = seedArtist(app);
  const third = seedArtist(app);
  const acc1 = seedAccount(app, { artistId: first, platform: 'p', accountUid: 'u-1' });
  const acc2 = seedAccount(app, { artistId: second, platform: 'p', accountUid: 'u-1' });

  const dupMove = await app.request('POST', '/api/accounts', { artistId: second, platform: 'p', accountUid: 'u-1' });
  assert.ok(dupMove.status >= 400, '改判撞 UNIQUE 必须失败回滚');
  const db = app.openDb({ readOnly: true });
  assert.equal(db.prepare('SELECT artist_id FROM account WHERE id = ?').get(acc1).artist_id, first);
  db.close();

  const movedThird = await app.request('POST', '/api/accounts', { artistId: third, platform: 'p', accountUid: 'u-1' });
  assert.equal(movedThird.status, 200);
  assert.equal(movedThird.body.conflicts.length, 1);

  const unbound = await app.request('DELETE', `/api/accounts/${acc2}`);
  assert.equal(unbound.status, 200);
  assert.equal(unbound.body.removed, true);
  assert.equal(unbound.body.conflicts.length, 0);
  assert.equal((await app.request('GET', '/api/identity/conflicts')).body.conflicts.length, 0);

  // 归档退出有效集同样解除冲突
  const acc3 = seedAccount(app, { artistId: second, platform: 'p', accountUid: 'u-1' });
  assert.equal((await app.request('GET', '/api/identity/conflicts')).body.conflicts.length, 1);
  const pending = await app.request('PATCH', `/api/accounts/${acc3}`, { status: 'pending_archive' });
  assert.equal(pending.status, 200);
  assert.equal(pending.body.conflicts, undefined);
  const archived = await app.request('PATCH', `/api/accounts/${acc3}`, { status: 'archived', confirmArchive: true });
  assert.equal(archived.status, 200);
  assert.equal(archived.body.account.status, 'archived');
  assert.equal(archived.body.conflicts.length, 0);
  assert.equal((await app.request('GET', '/api/identity/conflicts')).body.conflicts.length, 0);
});
