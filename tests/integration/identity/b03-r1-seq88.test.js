// B03-R1（seq 88，归属 B02）：
// (1) 弱证据候选不经确认不产生 account 记录，确认只走两处正式入口；
// (2) 同平台同账号 ID 挂两个画师只产生只读冲突，不自动合并/拆分/改身份；跨平台无证据不合并。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const CONFLICT_EVIDENCE = [{ kind: 'homepage_link', url: 'https://example.test/1' }];
const getApp = createSharedServer(before, after, { prefix: 'r275-b03-seq88-' });

function seedConfirmedArtist(app) {
  const db = app.openDb();
  const id = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare('INSERT INTO artist_fetch_scope (artist_id) VALUES (?)').run(id);
  db.close();
  return id;
}

function accountSnapshot(app, artistIds = null) {
  const db = app.openDb({ readOnly: true });
  const rows = db.prepare('SELECT * FROM account').all();
  db.close();
  return rows
    .filter((a) => !artistIds || artistIds.includes(a.artist_id))
    .map((a) => `${a.id}:${a.artist_id}:${a.platform}:${a.account_uid}:${a.binding_origin}:${a.status}`)
    .sort();
}

test('B03-R1 弱证据候选不经确认不产生 account 记录；确认只经入口①写绑定', async () => {
  const app = getApp();
  const artistId = seedConfirmedArtist(app);

  const res = await app.request('POST', '/api/identify', {
    platform: 'p', accountUid: 'u-weak-1', artistId, displayName: '候选甲',
  });
  assert.equal(res.status, 200);
  assert.equal(res.body.outcome, 'ok');
  assert.equal(res.body.candidates.length, 1);
  assert.equal(res.body.candidates[0].strength, 'weak');
  assert.equal(res.body.candidates[0].queued, true);
  const candidateId = res.body.candidates[0].candidateId;

  assert.deepEqual(accountSnapshot(app, [artistId]), []);
  const db0 = app.openDb({ readOnly: true });
  assert.equal(db0.prepare('SELECT status FROM binding_candidate WHERE id = ?').get(candidateId).status, 'pending');
  db0.close();

  const confirmed = await app.request('POST', `/api/binding-candidates/${candidateId}/confirm`);
  assert.equal(confirmed.status, 200);
  assert.equal(confirmed.body.created, true);
  assert.equal(confirmed.body.account.binding_origin, 'manual');
  assert.deepEqual(accountSnapshot(app, [artistId]), [
    `${confirmed.body.account.id}:${artistId}:p:u-weak-1:manual:active`,
  ]);
  const db1 = app.openDb({ readOnly: true });
  assert.equal(db1.prepare('SELECT status FROM binding_candidate WHERE id = ?').get(candidateId).status, 'confirmed');
  db1.close();
});

test('B03-R1 入口② POST /accounts 人工建档；跨平台同 UID 无证据不合并', async () => {
  const app = getApp();
  const a = seedConfirmedArtist(app);
  const b = seedConfirmedArtist(app);

  const first = await app.request('POST', '/api/accounts', {
    artistId: a, platform: 'p', accountUid: 'u-cross-1', displayName: '甲',
  });
  assert.equal(first.status, 200);
  assert.equal(first.body.account.binding_origin, 'manual');

  const second = await app.request('POST', '/api/accounts', {
    artistId: b, platform: 'y', accountUid: 'u-cross-1', displayName: '乙',
  });
  assert.equal(second.status, 200);
  assert.notEqual(second.body.account.id, first.body.account.id);
  assert.equal(second.body.account.artist_id, b);

  const db = app.openDb({ readOnly: true });
  const accounts = db.prepare('SELECT * FROM account WHERE account_uid = ?').all('u-cross-1');
  db.close();
  assert.equal(accounts.length, 2);
  assert.deepEqual(
    accounts.map((r) => `${r.platform}:${r.account_uid}:${r.artist_id}`).sort(),
    [`p:u-cross-1:${a}`, `y:u-cross-1:${b}`].sort(),
  );
  const conflicts = await app.request('GET', '/api/identity/conflicts');
  assert.equal(conflicts.body.conflicts.some((c) => c.accountUid === 'u-cross-1'), false);
});

test('B03-R1 同平台同账号 ID 挂两个画师：只产生只读冲突，自动路径不改写人工绑定', async () => {
  const app = getApp();
  const first = seedConfirmedArtist(app);
  const second = seedConfirmedArtist(app);
  // 人工 POST /api/accounts 对同键会改判归属；以存量双绑定行构造只读冲突契约。
  const db = app.openDb();
  db.prepare("INSERT INTO account (artist_id, platform, account_uid, display_name, status, binding_origin, binding_evidence) VALUES (?, 'p', 'u-dup-1', 'A', 'active', 'manual', ?)").run(first, JSON.stringify(CONFLICT_EVIDENCE));
  db.prepare("INSERT INTO account (artist_id, platform, account_uid, display_name, status, binding_origin, binding_evidence) VALUES (?, 'p', 'u-dup-1', 'B', 'active', 'manual', ?)").run(second, JSON.stringify(CONFLICT_EVIDENCE));
  db.close();

  const beforeSnap = accountSnapshot(app, [first, second]);
  const viaHttp = await app.request('GET', '/api/identity/conflicts');
  assert.equal(viaHttp.status, 200);
  const conflict = viaHttp.body.conflicts.find((c) => c.platform === 'p' && c.accountUid === 'u-dup-1');
  assert.ok(conflict, '同平台同 UID 挂两画师必须检出冲突');
  assert.deepEqual(
    conflict.artists.map((a) => a.artistId).sort((x, y) => x - y),
    [first, second].sort((x, y) => x - y),
  );
  assert.deepEqual(accountSnapshot(app, [first, second]), beforeSnap);

  // 自动识别遇人工绑定不得改写任何已有绑定行
  const auto = await app.request('POST', '/api/identify', {
    artistId: first, platform: 'p', accountUid: 'u-dup-1', displayName: 'X',
  });
  assert.equal(auto.status, 200);
  assert.deepEqual(accountSnapshot(app, [first, second]), beforeSnap);
});

test('B03-R1 客户端伪造 evidence 不得冒充强证据绕过候选确认队列', async () => {
  const app = getApp();
  const artistId = seedConfirmedArtist(app);
  const res = await app.request('POST', '/api/identify', {
    artistId, platform: 'p', accountUid: 'u-forged-2', displayName: '伪造强证', evidence: CONFLICT_EVIDENCE,
  });
  assert.equal(res.status, 200);
  const c = res.body.candidates[0];
  assert.equal(c.strength, 'weak');
  assert.equal(c.queued, true);
  const db = app.openDb({ readOnly: true });
  assert.equal(db.prepare("SELECT * FROM account WHERE platform = 'p' AND account_uid = 'u-forged-2'").get(), undefined);
  db.close();
});
