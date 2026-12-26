// 本地目录扫描集成用例（571/572/573/574/575/577）——进程/HTTP/SQLite 黑盒行为契约测试。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const IMG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const getServer = createSharedServer(before, after, { prefix: 'r275-lib-scanner-' });

async function resetLibrary(srv) {
  for (const name of fs.readdirSync(srv.libraryRoot)) {
    fs.rmSync(path.join(srv.libraryRoot, name), { recursive: true, force: true });
  }
  const r = await srv.request('POST', '/api/library/rescan');
  assert.equal(r.status, 200);
}

function makeFolder(root, folderName, files) {
  const dir = path.join(root, folderName);
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(dir, name), content);
  }
  return dir;
}

function sha256(abs) {
  return crypto.createHash('sha256').update(fs.readFileSync(abs)).digest('hex');
}

function listTree(root) {
  const out = [];
  const walk = (dir, rel) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) walk(path.join(dir, e.name), r);
      else out.push({ rel: r, hash: sha256(path.join(dir, e.name)) });
    }
  };
  walk(root, '');
  return out;
}

const listFolders = (db) => db.prepare('SELECT artist_id, rel_path FROM artist_folder ORDER BY rel_path').all();
const listFiles = (db, artistId) => db.prepare('SELECT id, artist_id, rel_path, owned, present FROM local_file WHERE artist_id = ? ORDER BY rel_path').all(artistId);
const getFile = (db, artistId, relPath) => db.prepare('SELECT * FROM local_file WHERE artist_id = ? AND rel_path = ?').get(artistId, relPath) ?? null;

test('571 新建画师文件夹被扫描发现并收录，默认保持勾选不变，身份未确认保持待识别不抓取', async () => {
  const srv = getServer();
  await resetLibrary(srv);
  const db = srv.openDb();
  makeFolder(srv.libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': IMG });
  const r = await srv.request('POST', '/api/library/rescan');
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.scan.added, ['画师甲']);
  const folders = listFolders(db);
  assert.equal(folders.length, 1);
  const artistId = folders[0].artist_id;
  // (1) 收录为画师 + (2) 默认关闭「导入时仅勾选新画师」时不自动叠加勾选
  assert.equal(db.prepare('SELECT 1 FROM artist_selection WHERE artist_id = ?').get(artistId) ?? null, null);
  const panel = await srv.request('GET', '/api/artist-panel');
  assert.equal(panel.status, 200);
  assert.equal(panel.body.artists.some((a) => a.artistId === artistId && a.selected === false), true);
  // (3) 身份未确认 → 待识别，不抓取（不在抓取集合）
  assert.equal(db.prepare('SELECT status FROM artist WHERE id = ?').get(artistId).status, 'pending_identity');
  assert.equal(db.prepare('SELECT 1 FROM artist_fetch_scope WHERE artist_id = ?').get(artistId) ?? null, null);
});

test('572 文件名可解析且可靠匹配时标记为已拥有/已下载，匹配不确定不标记、不触发重下', async () => {
  const srv = getServer();
  await resetLibrary(srv);
  const db = srv.openDb();
  makeFolder(srv.libraryRoot, '画师甲', {
    '144510338 p0 画师甲.jpg': IMG,
    '150385156 p0 画师甲.png': IMG,
    '99999 p0 别的画师.jpg': IMG,
    '乱码.jpg': IMG,
  });
  const r = await srv.request('POST', '/api/library/rescan');
  assert.equal(r.status, 200);
  const artistId = listFolders(db)[0].artist_id;
  const files = listFiles(db, artistId);
  // (1) 可靠匹配 → 标记已拥有/已下载
  assert.equal(files.length, 2);
  assert.ok(files.every((f) => f.owned === 1));
  assert.equal(r.body.scan.updated.length, 2, '扫描结果登记已拥有标记');
  // (2) 匹配不确定不标记
  assert.equal(getFile(db, artistId, '画师甲/99999 p0 别的画师.jpg'), null);
  assert.equal(getFile(db, artistId, '画师甲/乱码.jpg'), null);
  assert.ok(r.body.scan.unattributed.includes('画师甲/99999 p0 别的画师.jpg'));
  // (3) 标记不触发重新下载：owned 置位、present 仍为 1，无下载任务
  assert.ok(files.every((f) => f.present === 1));
  assert.equal(db.prepare('SELECT COUNT(*) AS cnt FROM download_task').get().cnt, 0);
});

test('573 归属不确定的本地图片不移动/不改名、不入瀑布流、可在人工核对清单被查看', async () => {
  const srv = getServer();
  await resetLibrary(srv);
  const db = srv.openDb();
  const folderDir = makeFolder(srv.libraryRoot, '画师甲', {
    '144510338 p0 画师甲.jpg': IMG,
    '99999 p0 不确定.jpg': IMG,
  });
  const before = listTree(folderDir);
  const r = await srv.request('POST', '/api/library/rescan');
  assert.equal(r.status, 200);
  const artistId = listFolders(db)[0].artist_id;
  // (1) 文件操作清单为空：目录树逐字节不变
  assert.deepEqual(listTree(folderDir), before);
  // (2) 不参与瀑布流展示：没有登记行（无展示数据基础）
  assert.equal(getFile(db, artistId, '画师甲/99999 p0 不确定.jpg'), null);
  // (3) 保留原状并可在人工核对清单中被查看
  assert.ok(r.body.scan.unattributed.includes('画师甲/99999 p0 不确定.jpg'));
  assert.equal(fs.readFileSync(path.join(folderDir, '99999 p0 不确定.jpg')).equals(IMG), true);
});

test('574 画师文件夹整体新增/移除持续同步，不把内部文件增删纳入本条判据', async () => {
  const srv = getServer();
  await resetLibrary(srv);
  const db = srv.openDb();
  makeFolder(srv.libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': IMG });
  makeFolder(srv.libraryRoot, '画师乙', { '150385156 p0 画师乙.jpg': IMG });
  assert.equal((await srv.request('POST', '/api/library/rescan')).status, 200);
  assert.equal(listFolders(db).length, 2);
  // (1) 文件夹级新增同步
  makeFolder(srv.libraryRoot, '画师丙', { '160000000 p0 画师丙.jpg': IMG });
  const added = await srv.request('POST', '/api/library/rescan');
  assert.equal(added.status, 200);
  assert.deepEqual(added.body.scan.added, ['画师丙']);
  assert.equal(listFolders(db).length, 3);
  // (1) 文件夹级移除同步（确认盘上缺席后清除）
  fs.rmSync(path.join(srv.libraryRoot, '画师乙'), { recursive: true, force: true });
  const removed = await srv.request('POST', '/api/library/rescan');
  assert.equal(removed.status, 200);
  assert.deepEqual(removed.body.scan.removedFolders, ['画师乙']);
  assert.equal(listFolders(db).length, 2);
});

test('575 内部文件增删在启动/手动刷新时扫描，不注册监听，结果更新已拥有/缺失标记', async () => {
  const srv = getServer();
  await resetLibrary(srv);
  const db = srv.openDb();
  makeFolder(srv.libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': IMG });
  assert.equal((await srv.request('POST', '/api/library/rescan')).status, 200);
  const artistId = listFolders(db)[0].artist_id;
  assert.equal(listFiles(db, artistId).length, 1);

  // (1) 内部文件新增：未刷新前不被持续监听自动收录，手动刷新扫描发现
  fs.writeFileSync(path.join(srv.libraryRoot, '画师甲', '150385156 p0 画师甲.png'), IMG);
  await new Promise((resolve) => setTimeout(resolve, 250));
  assert.equal(listFiles(db, artistId).length, 1, '无文件系统持续监听自动收录新增文件');
  assert.equal((await srv.request('POST', '/api/library/rescan')).status, 200);
  assert.equal(listFiles(db, artistId).length, 2);

  // (3) 内部文件删除：刷新时机统一核查后标缺失（未刷新前保持不变）
  fs.rmSync(path.join(srv.libraryRoot, '画师甲', '150385156 p0 画师甲.png'));
  await new Promise((resolve) => setTimeout(resolve, 250));
  const beforeRescan = listFiles(db, artistId).find((f) => f.rel_path.endsWith('150385156 p0 画师甲.png'));
  assert.equal(beforeRescan.present, 1, '无文件系统持续监听自动变更缺失状态');
  assert.equal((await srv.request('POST', '/api/library/rescan')).status, 200);
  const missing = listFiles(db, artistId).find((f) => f.rel_path.endsWith('150385156 p0 画师甲.png'));
  assert.equal(missing.present, 0);
});

test('577 库路径暂时不可访问时冻结同步、不触发批量删除，恢复后正常同步', async () => {
  const srv = getServer();
  await resetLibrary(srv);
  const db = srv.openDb();
  makeFolder(srv.libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': IMG });
  makeFolder(srv.libraryRoot, '画师乙', { '150385156 p0 画师乙.jpg': IMG });
  assert.equal((await srv.request('POST', '/api/library/rescan')).status, 200);
  const before = listFolders(db);

  // 路径不可访问
  fs.renameSync(srv.libraryRoot, `${srv.libraryRoot}_hidden`);
  const frozen = await srv.request('POST', '/api/library/rescan');
  assert.equal(frozen.status, 200);
  assert.equal(frozen.body.scan.reason, 'path_unavailable');
  assert.equal(frozen.body.scan.frozen, true);
  assert.deepEqual(frozen.body.scan.removedFolders, [], '不触发批量删除');
  assert.deepEqual(listFolders(db), before, '画师集合保持不变，不破坏管理数据');
  const status = await srv.request('GET', '/api/library/status');
  assert.equal(status.status, 200);
  assert.equal(status.body.status.pathAvailable, false, '提示路径不可用而非「画师已删除」');

  // (2) 恢复可访问后正常同步
  fs.renameSync(`${srv.libraryRoot}_hidden`, srv.libraryRoot);
  const resumed = await srv.request('POST', '/api/library/rescan');
  assert.equal(resumed.status, 200);
  assert.equal(resumed.body.scan.reason, 'ok');
  assert.deepEqual(listFolders(db), before);
});
