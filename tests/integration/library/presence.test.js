// 本地正式原图存在性核查集成用例（569/585/586）——进程/HTTP/SQLite 黑盒行为契约测试。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const IMG = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
const getServer = createSharedServer(before, after, { prefix: 'r275-lib-presence-' });

function resetLibrary(srv) {
  for (const name of fs.readdirSync(srv.libraryRoot)) {
    fs.rmSync(path.join(srv.libraryRoot, name), { recursive: true, force: true });
  }
}

function makeFolder(root, folderName, files) {
  const dir = path.join(root, folderName);
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(dir, name), content);
  }
  return dir;
}

function queryFiles(db, artistId) {
  return db.prepare('SELECT id, artist_id, rel_path, owned, present FROM local_file WHERE artist_id = ? ORDER BY rel_path').all(artistId);
}

test('569 本地文件缺失只标状态，作品记录与下载历史不动，不误判从未管理、不自动重下', async () => {
  const srv = getServer();
  resetLibrary(srv);
  const rescan0 = await srv.request('POST', '/api/library/rescan');
  assert.equal(rescan0.status, 200);
  const db = srv.openDb();
  const folderName = '画师甲-569';
  const fileName = `144510338 p0 ${folderName}.jpg`;
  makeFolder(srv.libraryRoot, folderName, { [fileName]: IMG });
  const scan1 = await srv.request('POST', '/api/library/rescan');
  assert.equal(scan1.status, 200);
  const artistId = db.prepare('SELECT artist_id FROM artist_folder WHERE rel_path = ?').get(folderName).artist_id;
  const before = queryFiles(db, artistId)[0];
  assert.equal(before.owned, 1);
  assert.equal(before.present, 1);

  // 用户在软件外删除/移动导致本地文件不存在
  fs.rmSync(path.join(srv.libraryRoot, folderName, fileName));
  const scan2 = await srv.request('POST', '/api/library/rescan');
  assert.equal(scan2.status, 200);
  const after = queryFiles(db, artistId);
  // (1) 保留作品记录与对应下载历史，不判「从未管理」
  assert.equal(after.length, 1);
  assert.equal(after[0].id, before.id);
  assert.equal(after[0].owned, 1, '下载历史/已拥有标记保留');
  // (2) 缺失只在核实后标记
  assert.equal(after[0].present, 0);
  // (3) 记录保留不触发自动重下
  const tasks = db.prepare('SELECT COUNT(*) AS cnt FROM download_task').get().cnt;
  assert.equal(tasks, 0, '缺失核实不得自动触发重下任务');
  assert.equal(queryFiles(db, artistId)[0].present, 0);
});

test('585 存在性核查时机限于后端启动与手动刷新，不注册监听、浏览路径不发起检查', async () => {
  const srv = getServer();
  resetLibrary(srv);
  await srv.request('POST', '/api/library/rescan');
  const db = srv.openDb();
  const folderName = '画师甲-585';
  const fileName = `144510339 p0 ${folderName}.jpg`;
  makeFolder(srv.libraryRoot, folderName, { [fileName]: IMG });
  assert.equal((await srv.request('POST', '/api/library/rescan')).status, 200);
  const artistId = db.prepare('SELECT artist_id FROM artist_folder WHERE rel_path = ?').get(folderName).artist_id;

  // 浏览/列表渲染路径不发起存在性检查
  const panel = await srv.request('GET', '/api/artist-panel');
  assert.equal(panel.status, 200);
  assert.equal(queryFiles(db, artistId)[0].present, 1);

  // 软件外删除文件后，不到刷新时机不检查、不自动变更状态（行为验证无文件监听）
  fs.rmSync(path.join(srv.libraryRoot, folderName, fileName));
  await new Promise((resolve) => setTimeout(resolve, 250));
  assert.equal((await srv.request('GET', '/api/artist-panel')).status, 200);
  assert.equal(queryFiles(db, artistId)[0].present, 1, '不在浏览卡片路径额外检查且无持续文件监听');

  // 手动刷新（真实 HTTP 路由）统一核查一次
  const res = await srv.request('POST', '/api/library/rescan');
  assert.equal(res.status, 200);
  assert.equal(res.body.presence.updates.length, 1);
  assert.equal(queryFiles(db, artistId)[0].present, 0, '核查结果更新下载状态');
});

test('586 核验放后台执行不阻塞，确认丢失后更新为缺失状态，核验期间不改作品记录与下载历史', async () => {
  const srv = getServer();
  resetLibrary(srv);
  await srv.request('POST', '/api/library/rescan');
  const db = srv.openDb();
  const folderName = '画师甲-586';
  const fileName = `144510340 p0 ${folderName}.jpg`;
  makeFolder(srv.libraryRoot, folderName, { [fileName]: IMG });
  assert.equal((await srv.request('POST', '/api/library/rescan')).status, 200);
  const artistId = db.prepare('SELECT artist_id FROM artist_folder WHERE rel_path = ?').get(folderName).artist_id;
  const before = queryFiles(db, artistId)[0];

  fs.rmSync(path.join(srv.libraryRoot, folderName, fileName));
  // (1) 核验与健康检查/列表读取并发不阻塞
  const rescanPromise = srv.request('POST', '/api/library/rescan');
  const [health, panel, rescan] = await Promise.all([
    srv.request('GET', '/api/health'),
    srv.request('GET', '/api/artist-panel'),
    rescanPromise,
  ]);
  assert.equal(health.status, 200);
  assert.equal(panel.status, 200);
  assert.equal(rescan.status, 200);
  assert.equal(rescan.body.presence.updates.length, 1);
  // (2) 确认丢失后更新为缺失状态
  assert.equal(queryFiles(db, artistId)[0].present, 0);
  // (3) 核验期间不改变作品记录与下载历史
  const after = queryFiles(db, artistId);
  assert.equal(after.length, 1);
  assert.equal(after[0].id, before.id);
  assert.equal(after[0].owned, 1);
});
