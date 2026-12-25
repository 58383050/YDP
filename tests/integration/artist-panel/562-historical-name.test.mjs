import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../helpers/server-contract.mjs';

test('562 historical panel name uses YWiki > Y > D > P without creating a current name', async (t) => {
  const srv = await startServer(t);
  const db = srv.openDb();
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  const read = async () => {
    const res = await srv.request('GET', '/api/artist-panel');
    assert.equal(res.status, 200);
    return res.body.artists.find((row) => row.artistId === artistId).name;
  };
  const currentName = () => db.prepare(
    "SELECT name FROM artist_name WHERE artist_id = ? AND kind = 'current' AND is_falsified = 0",
  ).get(artistId)?.name ?? null;

  assert.equal(await read(), null);
  for (const [platform, displayName] of [['P', 'pixiv'], ['D', 'dan'], ['Y', 'sarena']]) {
    db.prepare(
      "INSERT INTO account (artist_id, platform, account_uid, display_name) VALUES (?, ?, '41950', ?)",
    ).run(artistId, platform, displayName);
    assert.equal(await read(), displayName);
  }

  const wikiId = Number(
    db.prepare(
      "INSERT INTO artist_name (artist_id, name, kind, source, is_falsified) VALUES (?, 'Wiki name', 'alias', 'ywiki', 0)",
    ).run(artistId).lastInsertRowid,
  );
  db.prepare('UPDATE artist SET source_names = ? WHERE id = ?').run(JSON.stringify({ ywiki: wikiId }), artistId);
  assert.equal(await read(), 'Wiki name');
  assert.equal(currentName(), null);

  db.prepare(
    "INSERT INTO artist_name (artist_id, name, kind, source, is_falsified) VALUES (?, 'Chosen', 'current', 'manual', 0)",
  ).run(artistId);
  assert.equal(await read(), 'Chosen');
});
