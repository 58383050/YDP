import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after, { prefix: 'r275-misc-525-' });

function seedBatch(db, root, rows) {
  const batchId = Number(
    db.prepare("INSERT INTO misc_search_batch (root_path, status, created_at) VALUES (?, 'open', 1000)").run(root).lastInsertRowid,
  );
  const insert = db.prepare(
    `INSERT INTO misc_search_image
      (batch_id, ordinal, rel_path, content_sha256, status, verified_source_id, verified_artist_id, verified_artist_name, original_url, evidence, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1000)`,
  );
  rows.forEach((row, idx) => {
    insert.run(
      batchId,
      idx,
      row.relPath,
      row.sha256 ?? `hash-${idx}`,
      row.status,
      row.sourceId ?? null,
      row.artistId ?? null,
      row.artistName ?? null,
      row.originalUrl ?? null,
      row.evidence ? JSON.stringify(row.evidence) : null,
    );
  });
  return batchId;
}

test('525 集成：同名不同稳定 ID 各自判定，重名不合并', async (t) => {
  const srv = getServer();
  const db = srv.openDb();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-misc-525-dir-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.mkdirSync(path.join(dir, 'not found'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'a.png'), Buffer.from('a.png'));
  fs.writeFileSync(path.join(dir, 'b.png'), Buffer.from('b.png'));
  fs.writeFileSync(path.join(dir, 'not found', 'c.png'), Buffer.from('c.png'));

  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source, is_falsified) VALUES (?, '同名人', 'current', 'manual', 0)").run(artistId);
  db.prepare("INSERT INTO account (artist_id, platform, account_uid, display_name) VALUES (?, 'Y', 'stable-1', '')").run(artistId);

  const batchId = seedBatch(db, dir, [
    { relPath: 'a.png', status: 'verified', sourceId: 'yande', artistId: 'stable-1', artistName: '同名人', originalUrl: 'https://yande.re/post/show/1' },
    { relPath: 'b.png', status: 'verified', sourceId: 'yande', artistId: 'stable-2', artistName: '同名人', originalUrl: 'https://yande.re/post/show/2' },
    { relPath: 'not found/c.png', status: 'no_match' },
  ]);
  db.close();

  const res = await srv.request('GET', `/api/misc-search/batches/${batchId}`);
  assert.equal(res.status, 200);
  const read = res.body;
  assert.equal(read.counts.verified, 2);
  assert.equal(read.groups.length, 2);
  const byId = new Map(read.groups.map((group) => [group.artist.id, group]));
  assert.deepEqual(byId.get('stable-1').viewArtist, {
    state: 'registered',
    artistId,
    name: '同名人',
    platform: 'Y',
    accountUid: 'stable-1',
  });
  assert.equal(byId.get('stable-2').viewArtist.state, 'unregistered');
  assert.equal(byId.get('stable-2').viewArtist.artistId, undefined);
  assert.deepEqual(read.unknown.map((image) => image.relPath), ['not found/c.png']);
});

test('525 集成：同一稳定身份被绑到两个画师 → disputed，不指认任何一个', async (t) => {
  const srv = getServer();
  const db = srv.openDb();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-misc-525-disp-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.writeFileSync(path.join(dir, 'a.png'), Buffer.from('a.png'));

  const first = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  const second = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source, is_falsified) VALUES (?, '甲', 'current', 'manual', 0)").run(first);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source, is_falsified) VALUES (?, '乙', 'current', 'manual', 0)").run(second);
  db.prepare("INSERT INTO account (artist_id, platform, account_uid, display_name) VALUES (?, 'Y', 'stable-disputed-1', '')").run(first);
  db.prepare("INSERT INTO account (artist_id, platform, account_uid, display_name) VALUES (?, 'Y', 'stable-disputed-1', '')").run(second);

  const batchId = seedBatch(db, dir, [
    { relPath: 'a.png', status: 'verified', sourceId: 'yande', artistId: 'stable-disputed-1', artistName: '同名人', originalUrl: 'https://yande.re/post/show/1' },
  ]);
  db.close();

  const res = await srv.request('GET', `/api/misc-search/batches/${batchId}`);
  assert.equal(res.status, 200);
  const [group] = res.body.groups;
  assert.equal(group.artist.id, 'stable-disputed-1');
  assert.equal(group.viewArtist.state, 'disputed');
  assert.equal(group.viewArtist.artistId, undefined);
  assert.deepEqual([...group.viewArtist.candidates].sort((a, b) => a - b), [first, second].sort((a, b) => a - b));
});
