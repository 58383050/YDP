// 画师移除编排集成用例（570/576/581/582/583/584）。
// 零直接 src/server/ 导入与源码正则扫描；磁盘移除经真实进程 HTTP 契约验证，
// 无 HTTP 端点的 confirmed=false/pending()/cleanupCount() 经 _fixture.js 保留覆盖。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer } from '../../helpers/server-contract.mjs';
import { libraryFixture, makeFolder as makeFixtureFolder } from './_fixture.js';

const A = Buffer.from([1, 1, 1]);
const B = Buffer.from([2, 2, 2]);
const C = Buffer.from([3, 3, 3]);
const getServer = createSharedServer(before, after, { prefix: 'r275-lib-removal-' });

async function resetLibrary(srv) {
  for (const name of fs.readdirSync(srv.libraryRoot)) {
    fs.rmSync(path.join(srv.libraryRoot, name), { recursive: true, force: true });
  }
  const r = await srv.request('POST', '/api/library/rescan');
  assert.equal(r.status, 200);
}

function sha256(abs) {
  return crypto.createHash('sha256').update(fs.readFileSync(abs)).digest('hex');
}

function hashes(root) {
  const out = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((x, y) => x.name.localeCompare(y.name))) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else out.push(sha256(full));
    }
  };
  walk(root);
  return out.sort();
}

const folderOf = (db, rel) => db.prepare('SELECT artist_id, rel_path FROM artist_folder WHERE rel_path = ?').get(rel) ?? null;
const folderById = (db, id) => db.prepare('SELECT artist_id, rel_path FROM artist_folder WHERE artist_id = ?').get(id) ?? null;
const artistById = (db, id) => db.prepare('SELECT id, status FROM artist WHERE id = ?').get(id) ?? null;
const filesOf = (db, id) => db.prepare('SELECT id, artist_id, rel_path, owned, present FROM local_file WHERE artist_id = ? ORDER BY rel_path').all(id);
const namesOf = (db, id) => db.prepare('SELECT name FROM artist_name WHERE artist_id = ? ORDER BY id').all(id).map((r) => r.name);
const accountsOf = (db, id) => db.prepare('SELECT id, platform, account_uid FROM account WHERE artist_id = ?').all(id);

test('570 确认文件夹被移除后清除画师管理项与关联状态，不凭旧记录复活，范围限于该画师', async (t) => {
  // 未确认前不提前移除（583(3)，当前无 DELETE /api/artists HTTP 端点，经 _fixture.js 保留断言）
  {
    const { libraryRoot, identityRepo, services } = libraryFixture(t);
    makeFixtureFolder(libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': A });
    await services.scanner.scan();
    const pendingId = services.repo.findFolderByRelPath('画师甲').artist_id;
    assert.equal(services.removal.removeArtist({ artistId: pendingId, confirmed: false }).removed, false);
    assert.notEqual(identityRepo.getArtist(pendingId), null);
  }

  const srv = getServer();
  await resetLibrary(srv);
  const db = srv.openDb();
  makeFixtureFolder(srv.libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': A });
  makeFixtureFolder(srv.libraryRoot, '画师乙', { '150385156 p0 画师乙.jpg': B });
  assert.equal((await srv.request('POST', '/api/library/rescan')).status, 200);
  const a = folderOf(db, '画师甲').artist_id;
  const b = folderOf(db, '画师乙').artist_id;
  // 旧记录证据：经真实 HTTP/DB 写入旧别名与旧账号
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source, is_falsified) VALUES (?, '历史别名', 'alias', 'manual', 0)").run(a);
  const acc = await srv.request('POST', '/api/accounts', { artistId: a, platform: 'P', accountUid: 'uid-old', displayName: '旧账号' });
  assert.equal(acc.status, 200);

  fs.rmSync(path.join(srv.libraryRoot, '画师甲'), { recursive: true, force: true });
  const r = await srv.request('POST', '/api/library/rescan');
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.scan.removedFolders, ['画师甲']);
  // (1) 清除画师管理项与关联状态
  assert.equal(folderById(db, a), null);
  assert.equal(artistById(db, a), null);
  assert.deepEqual(filesOf(db, a), []);
  assert.deepEqual(namesOf(db, a), [], '旧别名已清除');
  assert.deepEqual(accountsOf(db, a), [], '旧账号已清除');
  // (3) 清除范围限于该画师，不波及其他画师
  assert.notEqual(folderById(db, b), null);
  assert.notEqual(artistById(db, b), null);
  // (2) 不凭旧记录自动复活：重新添加生成新画师记录，旧别名/旧账号不被复活
  makeFixtureFolder(srv.libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': A });
  assert.equal((await srv.request('POST', '/api/library/rescan')).status, 200);
  const fresh = folderOf(db, '画师甲');
  assert.notEqual(fresh, null, '重新添加生成新画师记录');
  assert.notEqual(artistById(db, fresh.artist_id), null);
  assert.deepEqual(namesOf(db, fresh.artist_id), ['画师甲'], '旧别名不复活');
  assert.deepEqual(accountsOf(db, fresh.artist_id), [], '旧账号不复活');
});

test('576 移除画师时其登记项被清理，不删除本地正式原图、不影响其他画师', async () => {
  const srv = getServer();
  await resetLibrary(srv);
  const db = srv.openDb();
  makeFixtureFolder(srv.libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': A });
  makeFixtureFolder(srv.libraryRoot, '画师乙', { '150385156 p0 画师乙.jpg': B });
  assert.equal((await srv.request('POST', '/api/library/rescan')).status, 200);
  const a = folderOf(db, '画师甲').artist_id;
  const b = folderOf(db, '画师乙').artist_id;
  const bHashes = hashes(path.join(srv.libraryRoot, '画师乙'));
  const bRows = filesOf(db, b);
  fs.rmSync(path.join(srv.libraryRoot, '画师甲'), { recursive: true, force: true });
  assert.equal((await srv.request('POST', '/api/library/rescan')).status, 200);
  assert.deepEqual(filesOf(db, a), []);
  assert.equal(folderById(db, a), null);
  assert.deepEqual(hashes(path.join(srv.libraryRoot, '画师乙')), bHashes);
  assert.deepEqual(filesOf(db, b), bRows);
});

test('581 移除画师只终止该画师相关任务，其他画师任务继续，收敛终止不留悬挂', async (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFixtureFolder(libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': A });
  makeFixtureFolder(libraryRoot, '画师乙', { '150385156 p0 画师乙.jpg': B });
  await services.scanner.scan();
  const a = services.repo.findFolderByRelPath('画师甲').artist_id;
  const b = services.repo.findFolderByRelPath('画师乙').artist_id;
  const bRows = services.repo.listFiles(b);
  const r = services.removal.removeArtist({ artistId: a, confirmed: true });
  assert.equal(r.removed, true);
  assert.equal(services.repo.getFolder(a), null);
  assert.deepEqual(services.repo.listFiles(a), []);
  assert.notEqual(services.repo.getFolder(b), null);
  assert.deepEqual(services.repo.listFiles(b), bRows);
  const again = services.removal.removeArtist({ artistId: a, confirmed: true });
  assert.equal(again.removed, false);
  assert.equal(again.reason, 'already_removed');
  assert.equal(services.renamer.pending(), null);
});

test('582 清除该画师历史登记，不清理其他画师、不删除库外原图、清理可重入', async () => {
  const srv = getServer();
  await resetLibrary(srv);
  const db = srv.openDb();
  makeFixtureFolder(srv.libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': A });
  makeFixtureFolder(srv.libraryRoot, '画师乙', { '150385156 p0 画师乙.jpg': B });
  assert.equal((await srv.request('POST', '/api/library/rescan')).status, 200);
  const a = folderOf(db, '画师甲').artist_id;
  const b = folderOf(db, '画师乙').artist_id;
  const bRows = filesOf(db, b);
  const outside = path.join(srv.dir, 'outside-582');
  fs.mkdirSync(outside, { recursive: true });
  const keepFile = path.join(outside, 'keep.jpg');
  fs.writeFileSync(keepFile, C);
  const outsideHash = sha256(keepFile);

  fs.rmSync(path.join(srv.libraryRoot, '画师甲'), { recursive: true, force: true });
  assert.equal((await srv.request('POST', '/api/library/rescan')).status, 200);
  assert.deepEqual(filesOf(db, a), []);
  assert.deepEqual(filesOf(db, b), bRows);
  assert.equal(fs.existsSync(keepFile), true);
  assert.equal(sha256(keepFile), outsideHash);
  // 清理可重入，重复刷新不报错
  assert.equal((await srv.request('POST', '/api/library/rescan')).status, 200);
});

test('583 确认移除后当前会话内画师即从列表消失，不要求重启，未确认前不提前移除', async (t) => {
  {
    const { services, libraryRoot } = libraryFixture(t);
    makeFixtureFolder(libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': A });
    makeFixtureFolder(libraryRoot, '画师乙', { '150385156 p0 画师乙.jpg': B });
    await services.scanner.scan();
    const a = services.repo.findFolderByRelPath('画师甲').artist_id;
    const b = services.repo.findFolderByRelPath('画师乙').artist_id;
    assert.equal(services.removal.removeArtist({ artistId: a, confirmed: false }).removed, false);
    assert.notEqual(services.repo.getFolder(a), null);
    assert.notEqual(services.repo.getFolder(b), null);
  }
  const srv = getServer();
  await resetLibrary(srv);
  const db = srv.openDb();
  makeFixtureFolder(srv.libraryRoot, '画师甲-583', { '144510338 p0 画师甲-583.jpg': A });
  makeFixtureFolder(srv.libraryRoot, '画师乙-583', { '150385156 p0 画师乙-583.jpg': B });
  assert.equal((await srv.request('POST', '/api/library/rescan')).status, 200);
  const a = folderOf(db, '画师甲-583').artist_id;
  const b = folderOf(db, '画师乙-583').artist_id;
  const beforePanel = await srv.request('GET', '/api/artist-panel');
  assert.equal(beforePanel.status, 200);
  assert.ok(beforePanel.body.artists.some((x) => x.artistId === a));
  fs.rmSync(path.join(srv.libraryRoot, '画师甲-583'), { recursive: true, force: true });
  assert.equal((await srv.request('POST', '/api/library/rescan')).status, 200);
  const afterPanel = await srv.request('GET', '/api/artist-panel');
  assert.equal(afterPanel.status, 200);
  const afterIds = afterPanel.body.artists.map((x) => x.artistId);
  assert.equal(afterIds.includes(a), false);
  assert.ok(afterIds.includes(b));
});

test('584 不新增强制关闭大图预览的行为（HTTP/SSE 契约与清理边界）', async (t) => {
  const srv = getServer();
  await resetLibrary(srv);
  makeFixtureFolder(srv.libraryRoot, '画师甲-584', { '144510338 p0 画师甲-584.jpg': A });
  assert.equal((await srv.request('POST', '/api/library/rescan')).status, 200);
  const sse = await srv.openSse();
  fs.rmSync(path.join(srv.libraryRoot, '画师甲-584'), { recursive: true, force: true });
  const res = await srv.request('POST', '/api/library/rescan');
  assert.equal(res.status, 200);
  await new Promise((resolve) => setTimeout(resolve, 300));
  const closeHit = sse.events.some((ev) => /close[-_]?preview|preview[-_]?close|forceClose/i.test(JSON.stringify(ev)));
  assert.equal(closeHit, false, '移除画师不得发射强制关闭预览事件');
  assert.equal(/close[-_]?preview|preview[-_]?close|forceClose/i.test(res.text), false);
  const { services } = libraryFixture(t);
  assert.equal(services.removal.cleanupCount(), 3);
});
