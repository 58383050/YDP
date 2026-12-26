// seq 549：拒绝候选后的勾选保持。deny（含独立建档的拆分 deny）不得清空
// 用户已勾选的其他画师；无独立建档的普通 deny 不应改变任何勾选。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer, startMockHttp } from '../../helpers/server-contract.mjs';

const getApp = createSharedServer(before, after, { prefix: 'r275-549-deny-sel-' });

function listSelection(app) {
  const db = app.openDb({ readOnly: true });
  const rows = db.prepare('SELECT artist_id FROM artist_selection ORDER BY artist_id').all().map((r) => r.artist_id);
  db.close();
  return rows;
}

async function seedWorld(t, app, suffix) {
  const mock = await startMockHttp(t, (_req, res) => {
    res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({
      posts: [], tags: { other: 'artist' },
    }));
  });
  const folderName = `home_${suffix}`;
  fs.mkdirSync(path.join(app.libraryRoot, folderName), { recursive: true });
  fs.writeFileSync(path.join(app.libraryRoot, folderName, `yande.re 912 bystander guest.jpg`), Buffer.from('A'));
  const db = app.openDb();
  db.prepare("UPDATE source_adapter SET target_domain = ? WHERE source = 'Y'").run(mock.baseUrl);
  const owner = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  const other = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare('INSERT INTO artist_folder (artist_id, rel_path) VALUES (?, ?)').run(owner, folderName);
  db.prepare('INSERT OR REPLACE INTO artist_selection (artist_id) VALUES (?), (?)').run(owner, other);
  const addCand = (uid, name) => {
    const d = app.openDb();
    const id = Number(d.prepare(
      "INSERT INTO binding_candidate (artist_id, platform, account_uid, display_name, evidence, status) VALUES (?, 'Y', ?, ?, ?, 'pending')",
    ).run(owner, uid, name, JSON.stringify([{ kind: 'catalog_tag', tag: name }])).lastInsertRowid);
    d.close();
    return id;
  };
  db.close();
  return { owner, other, addCand };
}

test('549 plain deny clears only the candidate and keeps every selection', async (t) => {
  const app = getApp();
  const { owner, other, addCand } = await seedWorld(t, app, 'plain');
  const beforeSel = listSelection(app);
  assert.ok(beforeSel.includes(owner) && beforeSel.includes(other));
  const id = addCand('82', 'guest_plain');
  const result = await app.request('POST', `/api/binding-candidates/${id}/deny`);
  assert.equal(result.status, 200);
  assert.equal(result.body.artistId, null);
  const db = app.openDb({ readOnly: true });
  assert.equal(db.prepare('SELECT status FROM binding_candidate WHERE id = ?').get(id).status, 'denied');
  db.close();
  assert.deepEqual(listSelection(app), beforeSel);
});

test('549 split deny preserves prior selections without stacking the new artist when default pref is off', async (t) => {
  const app = getApp();
  const { owner, other, addCand } = await seedWorld(t, app, 'split');
  const beforeSel = listSelection(app);
  const id = addCand('83', 'guest_split');
  const result = await app.request('POST', `/api/binding-candidates/${id}/deny`, {
    createIndependentArtist: true,
  });
  assert.equal(result.status, 200);
  assert.notEqual(result.body.artistId, owner);
  assert.deepEqual(listSelection(app), beforeSel);
  assert.ok(listSelection(app).includes(owner));
  assert.ok(listSelection(app).includes(other));
});
