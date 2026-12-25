// seq 549 / 1B：manual_split 专用拆分路径的迁图回滚。
// 走真实服务 POST /api/binding-candidates/:id/deny + createIndependentArtist，候选带 manual_split 证据；
// 迁图过程中以 SQLite 触发器注入失败，必须整体回滚：文件留在原目录、候选仍 pending、不新建画师。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const A = Buffer.from('asset-A-549-manual');
const B = Buffer.from('asset-B-549-manual');
const getApp = createSharedServer(before, after, { prefix: 'r275-549-manual-' });

function seedWorld(app, tag) {
  const homeDir = `2sham_${tag}`;
  const moveDir = `niliuchahui_${tag}`;
  const keep = `yande.re 1136180 ${homeDir}.png`;
  const move = `yande.re 1136181 ${moveDir} ${homeDir}.png`;
  const root = app.libraryRoot;
  fs.mkdirSync(path.join(root, homeDir, 'old'), { recursive: true });
  fs.writeFileSync(path.join(root, homeDir, keep), A);
  fs.writeFileSync(path.join(root, homeDir, 'old', move), B);

  const db = app.openDb();
  const original = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare('INSERT INTO artist_folder (artist_id, rel_path) VALUES (?, ?)').run(original, homeDir);
  db.prepare('INSERT INTO local_file (artist_id, rel_path, present, owned) VALUES (?, ?, 1, 1)').run(original, `${homeDir}/${keep}`);
  db.prepare('INSERT INTO local_file (artist_id, rel_path, present, owned) VALUES (?, ?, 1, 1)').run(original, `${homeDir}/old/${move}`);

  const wKeep = 1136180 + (tag === 'ok' ? 0 : 10);
  const wMove = 1136181 + (tag === 'ok' ? 0 : 10);
  for (const [id, pid, tags, types] of [
    [wKeep, String(wKeep), [homeDir], { [homeDir]: 'artist' }],
    [wMove, String(wMove), [moveDir, homeDir], { [moveDir]: 'artist', [homeDir]: 'artist' }],
  ]) {
    db.prepare('INSERT OR REPLACE INTO work (id, created_at) VALUES (?, 1)').run(id);
    db.prepare("INSERT OR REPLACE INTO work_source (work_id, source, source_pid, status) VALUES (?, 'Y', ?, 'available')").run(id, pid);
    db.prepare("INSERT OR REPLACE INTO work_meta (work_id, tags_json, meta_source, updated_at) VALUES (?, ?, 'Y', 1)").run(id, JSON.stringify({ tags, types }));
  }

  const home = Number(db.prepare(
    "INSERT INTO account (artist_id, platform, account_uid, display_name, status, binding_origin, binding_evidence) VALUES (?, 'Y', ?, ?, 'active', 'auto', ?)",
  ).run(original, tag === 'ok' ? '100' : '200', homeDir, JSON.stringify([{ kind: 'catalog_tag', tag: homeDir }])).lastInsertRowid);
  const personUid = tag === 'ok' ? '35115' : '35116';
  const person = Number(db.prepare(
    "INSERT INTO account (artist_id, platform, account_uid, display_name, status, binding_origin, binding_evidence) VALUES (?, 'Y', ?, ?, 'active', 'manual', ?)",
  ).run(original, personUid, moveDir, JSON.stringify([{ kind: 'catalog_tag', tag: moveDir }])).lastInsertRowid);
  const id = Number(db.prepare(
    "INSERT INTO binding_candidate (artist_id, platform, account_uid, display_name, evidence, status) VALUES (?, 'Y', ?, ?, ?, 'pending')",
  ).run(original, personUid, moveDir, JSON.stringify([
    { kind: 'manual_split', accountId: person, homeId: home, homeTag: homeDir },
    { kind: 'split_work', source: 'Y', workId: String(wMove) },
  ])).lastInsertRowid);
  db.close();
  return { root, homeDir, moveDir, original, keep, move, id, personUid };
}

test('549 manual_split split succeeds and moves only the verified work', async () => {
  const app = getApp();
  const { root, homeDir, moveDir, original, keep, move, id, personUid } = seedWorld(app, 'ok');
  const res = await app.request('POST', `/api/binding-candidates/${id}/deny`, {
    createIndependentArtist: true,
  });
  assert.equal(res.status, 200);
  const db = app.openDb({ readOnly: true });
  assert.equal(db.prepare('SELECT status FROM binding_candidate WHERE id = ?').get(id).status, 'denied');
  assert.equal(db.prepare('SELECT account_uid FROM account WHERE artist_id = ?').get(res.body.artistId).account_uid, personUid);
  assert.equal(db.prepare('SELECT rel_path FROM artist_folder WHERE artist_id = ?').get(res.body.artistId).rel_path, moveDir);
  assert.ok(db.prepare('SELECT id FROM local_file WHERE artist_id = ? AND rel_path = ?').get(original, `${homeDir}/${keep}`));
  db.close();
  assert.deepEqual(fs.readFileSync(path.join(root, moveDir, 'old', move)), B);
  assert.equal(fs.existsSync(path.join(root, homeDir, 'old', move)), false);
  assert.deepEqual(fs.readFileSync(path.join(root, homeDir, keep)), A);
});

test('549 manual_split split rolls files, artist and denial back when the move fails', async () => {
  const app = getApp();
  const { root, homeDir, moveDir, original, move, id, personUid } = seedWorld(app, 'rb');
  const db0 = app.openDb();
  const artistCountBefore = db0.prepare('SELECT COUNT(*) AS n FROM artist').get().n;
  db0.exec(
    "CREATE TRIGGER fail_manual_move BEFORE UPDATE OF artist_id ON local_file " +
    "BEGIN SELECT RAISE(ABORT,'move'); END",
  );
  db0.close();

  try {
    const res = await app.request('POST', `/api/binding-candidates/${id}/deny`, {
      createIndependentArtist: true,
    });
    assert.notEqual(res.status, 200);
    assert.deepEqual(fs.readFileSync(path.join(root, homeDir, 'old', move)), B);
    assert.equal(fs.existsSync(path.join(root, moveDir)), false);
    const db = app.openDb({ readOnly: true });
    assert.equal(db.prepare('SELECT status FROM binding_candidate WHERE id = ?').get(id).status, 'pending');
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM artist').get().n, artistCountBefore);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM account WHERE platform = 'Y' AND account_uid = ?").get(personUid).n, 1);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM account WHERE artist_id = ?').get(original).n, 2);
    db.close();
  } finally {
    const dbDrop = app.openDb();
    dbDrop.exec('DROP TRIGGER IF EXISTS fail_manual_move');
    dbDrop.close();
  }
});
