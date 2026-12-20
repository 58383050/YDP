// seq 549 / 1B：manual_split 专用拆分路径的迁图回滚。
// 走 POST /binding-candidates/:id/deny + createIndependentArtist，候选带 manual_split 证据；
// 迁图过程中注入 SQLite 失败，必须整体回滚：文件留在原目录、候选仍 pending、不新建画师。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { libraryFixture, makeFolder, A, B, call, startServer } from '../library/_fixture.js';
import { createIdentityRoutes } from '../../../src/server/identity/routes.js';
import { createMetadata } from '../../../src/server/platform/works/metadata.js';

async function setup(t) {
  const { db, libraryRoot: root, services: library, identityRepo: repo } = libraryFixture(t);
  const keep = 'yande.re 1136180 2sham.png';
  const move = 'yande.re 1136181 niliuchahui 2sham.png';
  makeFolder(root, '2sham', { [keep]: A });
  makeFolder(root, '2sham/old', { [move]: B });
  await library.verifyAtStartup();
  const original = library.repo.findFolderByRelPath('2sham').artist_id;
  for (const [id, tags, types] of [
    [1136180, ['2sham'], { '2sham': 'artist' }],
    [1136181, ['niliuchahui', '2sham'], { niliuchahui: 'artist', '2sham': 'artist' }],
  ]) {
    db.prepare('INSERT INTO work(id,created_at) VALUES(?,1)').run(id);
    db.prepare("INSERT INTO work_source(work_id,source,source_pid,status) VALUES(?,'Y',?,'available')")
      .run(id, String(id));
    createMetadata(db).applyVisit({ workId: id, source: 'Y', tags, tagTypes: types });
  }
  // 手动绑定账号 person，home 为目录锚点。
  const home = repo.addAccount({ artistId: original, platform: 'Y', accountUid: '100',
    displayName: '2sham', origin: 'auto', evidence: [{ kind: 'catalog_tag', tag: '2sham' }] });
  const person = repo.addAccount({ artistId: original, platform: 'Y', accountUid: '35115',
    displayName: 'niliuchahui', origin: 'manual', evidence: [{ kind: 'catalog_tag', tag: 'niliuchahui' }] });
  const id = repo.addCandidate({ artistId: original, platform: 'Y', accountUid: '35115',
    displayName: 'niliuchahui', evidence: [{ kind: 'manual_split', accountId: person,
      homeId: home, homeTag: '2sham' }, { kind: 'split_work', source: 'Y', workId: '1136181' }] });
  const base = await startServer(t, createIdentityRoutes({ assignOwner: () => {}, repo, library, db }));
  return { db, root, library, repo, original, keep, move, id, base };
}

test('549 manual_split split succeeds and moves only the verified work', async t => {
  const { root, library, repo, original, keep, move, id, base } = await setup(t);
  const { status, body } = await call(base, `/api/binding-candidates/${id}/deny`, {
    method: 'POST', body: { createIndependentArtist: true },
  });
  assert.equal(status, 200);
  assert.equal(repo.getCandidate(id).status, 'denied');
  assert.equal(repo.listAccounts(body.artistId)[0].account_uid, '35115');
  assert.equal(library.repo.getFolder(body.artistId).rel_path, 'niliuchahui');
  assert.deepEqual(fs.readFileSync(path.join(root, 'niliuchahui/old', move)), B);
  assert.equal(fs.existsSync(path.join(root, '2sham/old', move)), false);
  assert.deepEqual(fs.readFileSync(path.join(root, '2sham', keep)), A);
  assert.ok(library.repo.getFile(original, '2sham/' + keep));
});

test('549 manual_split split rolls files, artist and denial back when the move fails', async t => {
  const { db, root, library, repo, original, move, id, base } = await setup(t);
  let moved = false;
  db.function('observe_manual_move', () => {
    moved = fs.existsSync(path.join(root, 'niliuchahui/old', move))
      && !fs.existsSync(path.join(root, '2sham/old', move));
    return 1;
  });
  db.exec("CREATE TRIGGER fail_manual_move BEFORE UPDATE OF artist_id ON local_file "
    + "BEGIN SELECT observe_manual_move(); SELECT RAISE(ABORT,'move'); END");
  const { status } = await call(base, `/api/binding-candidates/${id}/deny`, {
    method: 'POST', body: { createIndependentArtist: true },
  });
  assert.notEqual(status, 200);
  assert.equal(moved, true);
  assert.deepEqual(fs.readFileSync(path.join(root, '2sham/old', move)), B);
  assert.equal(fs.existsSync(path.join(root, 'niliuchahui')), false);
  assert.equal(repo.getCandidate(id).status, 'pending');
  assert.equal(repo.listArtists().length, 1);
  assert.equal(repo.listAccountsByPlatformUid('Y', '35115').length, 1);
  assert.equal(repo.listAccounts(original).length, 2);
});
