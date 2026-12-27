// B05 M1 集成：seq 640 入口②——否认候选后独立建档遵循「导入时仅勾选新画师」设置（进程/HTTP/SQLite 黑盒契约）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../helpers/server-contract.mjs';

test('640 否认后独立建档遵循「导入时仅勾选新画师」设置（默认保持现选，开启独占新画师）', async (t) => {
  const srv = await startServer(t);
  const db = srv.openDb();
  const targetA = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  const targetB = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, 'TargetA', 'current', 'manual')").run(targetA);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, 'TargetB', 'current', 'manual')").run(targetB);
  db.prepare('INSERT INTO artist_selection (artist_id) VALUES (?)').run(targetA);

  const addCandidate = (artistId, platform, uid, displayName) => Number(
    db.prepare(
      "INSERT INTO binding_candidate (artist_id, platform, account_uid, display_name, evidence, status) VALUES (?, ?, ?, ?, '[]', 'pending')",
    ).run(artistId, platform, uid, displayName).lastInsertRowid,
  );
  const candidateId = addCandidate(targetA, 'Y', 'y-1', 'name');
  const candidateId2 = addCandidate(targetB, 'D', 'd-1', 'n2');
  const candidateId3 = addCandidate(targetB, 'D', 'd-2', 'n3');

  const selectionOf = () => db.prepare('SELECT artist_id FROM artist_selection ORDER BY artist_id').all().map((r) => r.artist_id);

  // 弱证据候选的默认否认分支（不建档）不产生勾选——既有行为不变
  const denied = await srv.request('POST', `/api/binding-candidates/${candidateId}/deny`, { createIndependentArtist: false });
  assert.equal(denied.status, 200);
  assert.equal(denied.body.artistId, null);
  assert.deepEqual(selectionOf(), [targetA]);

  // 独立建档分支：默认关闭开关时保持原勾选不变
  const res2 = await srv.request('POST', `/api/binding-candidates/${candidateId2}/deny`, { createIndependentArtist: true });
  assert.equal(res2.status, 200);
  assert.equal(typeof res2.body.artistId, 'number');
  assert.notEqual(res2.body.artistId, targetB);
  assert.equal(selectionOf().includes(res2.body.artistId), false);
  assert.deepEqual(selectionOf(), [targetA]);

  // 开启「导入时仅勾选新画师」后，独立建档改为独占勾选新画师
  const pref = await srv.request('PUT', '/api/ui-prefs/import_select_only_new_artist', { value: true });
  assert.equal(pref.status, 200);
  const res3 = await srv.request('POST', `/api/binding-candidates/${candidateId3}/deny`, { createIndependentArtist: true });
  assert.equal(res3.status, 200);
  assert.deepEqual(selectionOf(), [res3.body.artistId]);

  db.close();
});
