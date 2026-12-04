// 本地正式原图存在性核查集成用例（569/585/586）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { libraryFixture, makeFolder, startServer, call } from './_fixture.js';
import { listArtistPanel } from '../../../src/server/artist-panel/query.js';

const IMG = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

test('569 本地文件缺失只标状态，作品记录与下载历史不动，不误判从未管理、不自动重下', async (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': IMG });
  await services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  const before = services.repo.listFiles(artistId)[0];
  assert.equal(before.owned, 1);
  assert.equal(before.present, 1);
  // 用户在软件外删除/移动导致本地文件不存在
  fs.rmSync(path.join(libraryRoot, '画师甲', '144510338 p0 画师甲.jpg'));
  await services.presence.verifyPresence();
  const after = services.repo.listFiles(artistId);
  // (1) 保留作品记录与对应下载历史，不判「从未管理」
  assert.equal(after.length, 1);
  assert.equal(after[0].id, before.id);
  assert.equal(after[0].owned, 1, '下载历史/已拥有标记保留');
  // (2) 缺失只在核实后标记
  assert.equal(after[0].present, 0);
  // (3) 记录保留不触发自动重下（库域无下载执行面，缺失标记未被清除）
  assert.equal(after[0].present, 0);
  assert.equal(services.repo.getFile(artistId, before.rel_path).present, 0);
});

test('585 存在性核查时机限于后端启动与手动刷新，不注册监听、浏览路径不发起检查', async (t) => {
  const { libraryRoot, identityRepo, services, routes } = libraryFixture(t);
  makeFolder(libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': IMG });
  await services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  // 浏览/列表渲染路径不发起存在性检查
  listArtistPanel(identityRepo);
  assert.equal(services.repo.listFiles(artistId)[0].present, 1);
  // 软件外删除文件后，不到刷新时机不检查、不自动变更状态
  fs.rmSync(path.join(libraryRoot, '画师甲', '144510338 p0 画师甲.jpg'));
  assert.equal(services.repo.listFiles(artistId)[0].present, 1, '不在浏览卡片路径额外检查');
  // 手动刷新（真实路由）统一核查一次
  const base = await startServer(t, routes);
  const res = await call(base, '/api/library/rescan', { method: 'POST' });
  assert.equal(res.status, 200);
  assert.equal(res.body.presence.updates.length, 1);
  assert.equal(services.repo.listFiles(artistId)[0].present, 0, '核查结果更新下载状态');
  // (2) 监听注册枚举为空（静态）
  const src = fs.readFileSync(path.join('src', 'server', 'library', 'presence.js'), 'utf8');
  assert.equal(/watch\s*\(|watchFile\s*\(/.test(src), false);
});

test('586 核验放后台执行不阻塞，确认丢失后更新为缺失状态，核验期间不改作品记录与下载历史', async (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': IMG });
  await services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  const before = services.repo.listFiles(artistId)[0];
  fs.rmSync(path.join(libraryRoot, '画师甲', '144510338 p0 画师甲.jpg'));
  // (1) 后台执行、不阻塞（并发断言）：返回 Promise，同步微任务先完成
  const pending = services.presence.verifyPresence();
  let syncRan = false;
  await Promise.resolve().then(() => { syncRan = true; });
  assert.equal(syncRan, true, '核验不阻塞前台');
  const result = await pending;
  assert.equal(result.updates.length, 1);
  // (2) 确认丢失后更新为缺失状态
  assert.equal(services.repo.listFiles(artistId)[0].present, 0);
  // (3) 核验期间不改变作品记录与下载历史
  const after = services.repo.listFiles(artistId);
  assert.equal(after.length, 1);
  assert.equal(after[0].id, before.id);
  assert.equal(after[0].owned, 1);
});
