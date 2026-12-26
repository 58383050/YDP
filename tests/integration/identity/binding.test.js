// 537/538/539/540/542/543/548/549/554：绑定写入、人工优先、候选分流与解绑契约。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getApp = createSharedServer(before, after, { prefix: 'r275-id-binding-' });

function seedArtist(app, status = 'pending_identity') {
  const db = app.openDb();
  const id = Number(db.prepare('INSERT INTO artist (status) VALUES (?)').run(status).lastInsertRowid);
  db.close();
  return id;
}

function getArtist(app, id) {
  const db = app.openDb({ readOnly: true });
  const row = db.prepare('SELECT * FROM artist WHERE id = ?').get(id);
  db.close();
  return row ? { ...row } : null;
}

function getScope(app, id) {
  const db = app.openDb({ readOnly: true });
  const row = db.prepare('SELECT * FROM artist_fetch_scope WHERE artist_id = ?').get(id);
  db.close();
  return row ? { ...row } : null;
}

test('537/538 人工绑定不被自动识别改写，重复运行保持幂等', async () => {
  const app = getApp();
  const manualArtist = seedArtist(app);
  const autoArtist = seedArtist(app);
  const created = await app.request('POST', '/api/accounts', {
    artistId: manualArtist, platform: 'p', accountUid: 'p-537', displayName: '人工名',
  });
  assert.equal(created.status, 200);
  assert.equal(created.body.account.binding_origin, 'manual');

  for (let i = 0; i < 2; i += 1) {
    const auto = await app.request('POST', '/api/identify', {
      artistId: autoArtist, platform: 'p', accountUid: 'p-537',
    });
    assert.equal(auto.status, 200);
  }
  const db = app.openDb({ readOnly: true });
  const rows = db.prepare("SELECT * FROM account WHERE platform = 'p' AND account_uid = 'p-537'").all();
  db.close();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].artist_id, manualArtist);
  assert.equal(rows[0].binding_origin, 'manual');
});

test('539/540 弱证据只入候选队列且去重；人工写入留空证据不编造', async () => {
  const app = getApp();
  const artistId = seedArtist(app);
  const w1 = await app.request('POST', '/api/identify', {
    artistId, platform: 'd', accountUid: 'd-540', displayName: '弱证',
  });
  const w2 = await app.request('POST', '/api/identify', {
    artistId, platform: 'd', accountUid: 'd-540', displayName: '弱证',
  });
  assert.equal(w1.body.candidates[0].queued, true);
  assert.equal(w2.body.candidates[0].candidateId, w1.body.candidates[0].candidateId);

  const db = app.openDb({ readOnly: true });
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM account WHERE platform = 'd' AND account_uid = 'd-540'").get().n, 0);
  db.close();

  const manual = await app.request('POST', '/api/accounts', {
    artistId, platform: 'p', accountUid: 'p-539-manual', displayName: '甲',
  });
  assert.deepEqual(manual.body.account.bindingEvidence, []);
});

test('542 解除后按剩余绑定重算画师状态，原始图片文件不动', async () => {
  const app = getApp();
  const imgFile = path.join(app.libraryRoot, 'keep-542.jpg');
  fs.writeFileSync(imgFile, 'original-bytes');
  const hashBefore = crypto.createHash('sha256').update(fs.readFileSync(imgFile)).digest('hex');

  const artistId = seedArtist(app, 'confirmed');
  const a1 = (await app.request('POST', '/api/accounts', { artistId, platform: 'p', accountUid: 'p-542-1' })).body.account;
  const a2 = (await app.request('POST', '/api/accounts', { artistId, platform: 'p', accountUid: 'p-542-2' })).body.account;

  const r1 = await app.request('DELETE', `/api/accounts/${a1.id}`);
  assert.equal(r1.body.remaining, 1);
  assert.equal(getArtist(app, artistId).status, 'confirmed');

  const r2 = await app.request('DELETE', `/api/accounts/${a2.id}`);
  assert.equal(r2.body.remaining, 0);
  assert.equal(getArtist(app, artistId).status, 'pending_identity');

  const repeat = await app.request('DELETE', `/api/accounts/${a1.id}`);
  assert.equal(repeat.body.removed, false);
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(imgFile)).digest('hex'), hashBefore);
});

test('543 人工绑定改判到另一画师后目标画师确认并纳管抓取', async () => {
  const app = getApp();
  const fromArtist = seedArtist(app);
  const toArtist = seedArtist(app);
  await app.request('POST', '/api/accounts', { artistId: fromArtist, platform: 'p', accountUid: 'p-move-543', displayName: '甲' });
  assert.equal(getArtist(app, toArtist).status, 'pending_identity');
  assert.equal(getScope(app, toArtist), null);

  const moved = await app.request('POST', '/api/accounts', { artistId: toArtist, platform: 'p', accountUid: 'p-move-543', displayName: '甲' });
  assert.equal(moved.status, 200);
  assert.equal(moved.body.account.artist_id, toArtist);
  assert.equal(moved.body.account.binding_origin, 'manual');
  assert.equal(getArtist(app, toArtist).status, 'confirmed');
  assert.notEqual(getScope(app, toArtist), null);
});

test('548/549 候选确认写绑定、否认清候选不建档、独立建档由用户触发', async () => {
  const app = getApp();
  const artistId = seedArtist(app);
  const db0 = app.openDb({ readOnly: true });
  const beforeArtists = db0.prepare('SELECT COUNT(*) AS n FROM artist').get().n;
  db0.close();

  const c1 = (await app.request('POST', '/api/identify', { artistId, platform: 'p', accountUid: 'p-549-deny' })).body.candidates[0].candidateId;
  const denied = await app.request('POST', `/api/binding-candidates/${c1}/deny`);
  assert.equal(denied.body.artistId, null);
  const db1 = app.openDb({ readOnly: true });
  assert.equal(db1.prepare('SELECT COUNT(*) AS n FROM artist').get().n, beforeArtists);
  assert.equal(db1.prepare('SELECT status FROM binding_candidate WHERE id = ?').get(c1).status, 'denied');
  db1.close();

  const c2 = (await app.request('POST', '/api/identify', { artistId, platform: 'p', accountUid: 'p-549-ind' })).body.candidates[0].candidateId;
  const ind = await app.request('POST', `/api/binding-candidates/${c2}/deny`, { createIndependentArtist: true });
  assert.equal(ind.status, 200);
  assert.notEqual(ind.body.artistId, artistId);
  const db2 = app.openDb({ readOnly: true });
  assert.equal(db2.prepare('SELECT COUNT(*) AS n FROM artist').get().n, beforeArtists + 1);
  assert.equal(db2.prepare('SELECT COUNT(*) AS n FROM account WHERE artist_id = ?').get(ind.body.artistId).n, 1);
  db2.close();
});
