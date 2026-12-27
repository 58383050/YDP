// seq 835 / 补充裁决 1-4：勾选批量导入的服务端契约。
// 逐项走既有 POST /api/binding-candidates/:id/confirm：
// 手动确认允许同站多账号；部分失败保留已成功项；重复导入幂等拒绝；每次成功发通知。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getApp = createSharedServer(before, after, { prefix: 'r275-835-coop-' });

function seedArtist(app) {
  const db = app.openDb();
  const id = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare('INSERT INTO artist_fetch_scope (artist_id) VALUES (?)').run(id);
  db.close();
  return id;
}

function seedCandidate(app, artistId, { platform, accountUid, displayName }) {
  const db = app.openDb();
  const id = Number(db.prepare(
    "INSERT INTO binding_candidate (artist_id, platform, account_uid, display_name, evidence, status) VALUES (?, ?, ?, ?, '[]', 'pending')",
  ).run(artistId, platform, accountUid, displayName).lastInsertRowid);
  db.close();
  return id;
}

async function batchImport(app, ids) {
  const out = [];
  for (const id of ids) {
    const res = await app.request('POST', `/api/binding-candidates/${id}/confirm`);
    out.push({ id, ok: res.status === 200, status: res.status, body: res.body });
  }
  return out;
}

test('835 批量手动确认允许同站多账号全部成功并保留通知', async () => {
  const app = getApp();
  const artistId = seedArtist(app);
  const sse = await app.openSse();
  const ids = [
    seedCandidate(app, artistId, { platform: 'Y', accountUid: '501', displayName: 'y1' }),
    seedCandidate(app, artistId, { platform: 'D', accountUid: '601', displayName: 'd1' }),
    seedCandidate(app, artistId, { platform: 'S', accountUid: '701', displayName: 's1' }),
    seedCandidate(app, artistId, { platform: 'P', accountUid: '9001', displayName: 'p1' }),
    seedCandidate(app, artistId, { platform: 'Y', accountUid: '502', displayName: 'y2' }),
  ];

  const results = await batchImport(app, ids);
  const ok = results.filter((r) => r.ok);
  assert.equal(ok.length, 5, `5 项手动确认应全部成功，实际 ${ok.length}`);
  assert.equal(results.filter((r) => !r.ok).length, 0);

  const db = app.openDb({ readOnly: true });
  const accounts = db.prepare('SELECT platform FROM account WHERE artist_id = ?').all(artistId);
  db.close();
  assert.deepEqual(accounts.map((a) => a.platform).sort(), ['D', 'P', 'S', 'Y', 'Y']);
  const deadline = Date.now() + 3000;
  while (Date.now() < deadline && sse.events.filter((e) => e.event === 'identity-changed').length < 5) {
    await new Promise((r) => setTimeout(r, 25));
  }
  assert.ok(sse.events.filter((e) => e.event === 'identity-changed').length >= 5, '每次成功变更须发出 identity-changed 通知');
  sse.close();
});

test('835 批量导入部分失败保留已成功项，缺失项不影响其余项', async () => {
  const app = getApp();
  const artistId = seedArtist(app);
  const y1 = seedCandidate(app, artistId, { platform: 'Y', accountUid: '501', displayName: 'y1' });
  const y2 = seedCandidate(app, artistId, { platform: 'Y', accountUid: '502', displayName: 'y2' });
  const results = await batchImport(app, [y1, 999999, y2]);
  assert.equal(results[0].ok, true);
  assert.equal(results[1].ok, false);
  assert.equal(results[1].status, 404);
  assert.equal(results[2].ok, true);
  const db = app.openDb({ readOnly: true });
  const uids = db.prepare('SELECT account_uid FROM account WHERE artist_id = ?').all(artistId).map((a) => a.account_uid).sort();
  db.close();
  assert.deepEqual(uids, ['501', '502']);
});

test('835 重复导入幂等：已确认候选再次导入不产生重复账号', async () => {
  const app = getApp();
  const artistId = seedArtist(app);
  const y1 = seedCandidate(app, artistId, { platform: 'Y', accountUid: '501', displayName: 'y1' });
  await batchImport(app, [y1]);
  const again = await batchImport(app, [y1]);
  assert.equal(again[0].ok, false);
  assert.equal(again[0].status, 400);
  const db = app.openDb({ readOnly: true });
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM account WHERE artist_id = ?').get(artistId).n, 1);
  db.close();
});
