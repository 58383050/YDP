// 本地目录扫描集成用例：临时库 + 临时图库目录（真实文件 I/O）。
// 夹具经真实 API（scanner.scan / presence.verifyPresence）建立，不直接写库。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { libraryFixture, makeFolder, listTree } from './_fixture.js';
import { listArtistPanel } from '../../../src/server/artist-panel/query.js';

const IMG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

test('571 新建画师文件夹被扫描发现并收录，默认保持勾选不变，身份未确认保持待识别不抓取', async (t) => {
  const { libraryRoot, identityRepo, services } = libraryFixture(t);
  makeFolder(libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': IMG });
  const r = await services.scanner.scan();
  assert.deepEqual(r.added, ['画师甲']);
  const folders = services.repo.listFolders();
  assert.equal(folders.length, 1);
  const artistId = folders[0].artist_id;
  // (1) 收录为画师 + (2) 默认关闭「导入时仅勾选新画师」时不自动叠加勾选
  assert.equal(identityRepo.isSelected(artistId), false);
  assert.equal(listArtistPanel(identityRepo).artists.some((a) => a.artistId === artistId), true);
  // (3) 身份未确认 → 待识别，不抓取（不在抓取集合）
  assert.equal(identityRepo.getArtist(artistId).status, 'pending_identity');
  assert.equal(identityRepo.getFetchScope(artistId), null);
});

test('572 文件名可解析且可靠匹配时标记为已拥有/已下载，匹配不确定不标记、不触发重下', async (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '画师甲', {
    '144510338 p0 画师甲.jpg': IMG,
    '150385156 p0 画师甲.png': IMG,
    '99999 p0 别的画师.jpg': IMG,
    '乱码.jpg': IMG,
  });
  const r = await services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  const files = services.repo.listFiles(artistId);
  // (1) 可靠匹配 → 标记已拥有/已下载
  assert.equal(files.length, 2);
  assert.ok(files.every((f) => f.owned === 1));
  assert.equal(r.updated.length, 2, '扫描结果登记已拥有标记');
  // (2) 匹配不确定不标记
  assert.equal(services.repo.getFile(artistId, '画师甲/99999 p0 别的画师.jpg'), null);
  assert.equal(services.repo.getFile(artistId, '画师甲/乱码.jpg'), null);
  assert.ok(r.unattributed.includes('画师甲/99999 p0 别的画师.jpg'));
  // (3) 标记不触发重新下载：owned 置位、present 仍为 1，域内无下载执行面
  assert.ok(files.every((f) => f.present === 1));
});

test('573 归属不确定的本地图片不移动/不改名、不入瀑布流、可在人工核对清单被查看', async (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '画师甲', {
    '144510338 p0 画师甲.jpg': IMG,
    '99999 p0 不确定.jpg': IMG,
  });
  const folderDir = path.join(libraryRoot, '画师甲');
  const before = listTree(folderDir);
  const r = await services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  // (1) 文件操作清单为空：目录树逐字节不变
  assert.deepEqual(listTree(folderDir), before);
  // (2) 不参与瀑布流展示：没有登记行（无展示数据基础）
  assert.equal(services.repo.getFile(artistId, '画师甲/99999 p0 不确定.jpg'), null);
  // (3) 保留原状并可在人工核对清单中被查看（服务端只读清单，UI 展示入口归 B08）
  assert.ok(r.unattributed.includes('画师甲/99999 p0 不确定.jpg'));
  assert.equal(fs.readFileSync(path.join(folderDir, '99999 p0 不确定.jpg')).equals(IMG), true);
});

test('574 画师文件夹整体新增/移除持续同步，不把内部文件增删纳入本条判据', async (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': IMG });
  makeFolder(libraryRoot, '画师乙', { '150385156 p0 画师乙.jpg': IMG });
  await services.scanner.scan();
  assert.equal(services.repo.listFolders().length, 2);
  // (1) 文件夹级新增同步
  makeFolder(libraryRoot, '画师丙', { '160000000 p0 画师丙.jpg': IMG });
  const added = await services.scanner.scan();
  assert.deepEqual(added.added, ['画师丙']);
  assert.equal(services.repo.listFolders().length, 3);
  // (1) 文件夹级移除同步（确认盘上缺席后清除）
  fs.rmSync(path.join(libraryRoot, '画师乙'), { recursive: true, force: true });
  const removed = await services.scanner.scan();
  assert.deepEqual(removed.removedFolders, ['画师乙']);
  assert.equal(services.repo.listFolders().length, 2);
});

test('575 内部文件增删在启动/手动刷新时扫描，不注册监听，结果更新已拥有/缺失标记', async (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': IMG });
  await services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  assert.equal(services.repo.listFiles(artistId).length, 1);
  // (1) 内部文件新增：手动刷新扫描发现
  fs.writeFileSync(path.join(libraryRoot, '画师甲', '150385156 p0 画师甲.png'), IMG);
  await services.scanner.scan();
  assert.equal(services.repo.listFiles(artistId).length, 2);
  // (3) 内部文件删除：刷新时机统一核查后标缺失
  fs.rmSync(path.join(libraryRoot, '画师甲', '150385156 p0 画师甲.png'));
  await services.presence.verifyPresence();
  const missing = services.repo.listFiles(artistId).find((f) => f.rel_path.endsWith('150385156 p0 画师甲.png'));
  assert.equal(missing.present, 0);
  // (2) 不注册文件系统持续监听（静态扫描）
  const scannerSrc = fs.readFileSync(
    path.join('src', 'server', 'library', 'scanner.js'),
    'utf8',
  );
  assert.equal(/watch\s*\(|watchFile\s*\(/.test(scannerSrc), false);
});

test('577 库路径暂时不可访问时冻结同步、不触发批量删除，恢复后正常同步', async (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': IMG });
  makeFolder(libraryRoot, '画师乙', { '150385156 p0 画师乙.jpg': IMG });
  await services.scanner.scan();
  const before = services.repo.listFolders();
  // 路径不可访问
  fs.renameSync(libraryRoot, `${libraryRoot}_hidden`);
  const frozen = await services.scanner.scan();
  assert.equal(frozen.reason, 'path_unavailable');
  assert.equal(frozen.frozen, true);
  assert.deepEqual(frozen.removedFolders, [], '不触发批量删除');
  assert.deepEqual(services.repo.listFolders(), before, '画师集合保持不变，不破坏管理数据');
  assert.equal(services.pathConfig.status().pathAvailable, false, '提示路径不可用而非「画师已删除」');
  // (2) 恢复可访问后正常同步
  fs.renameSync(`${libraryRoot}_hidden`, libraryRoot);
  const resumed = await services.scanner.scan();
  assert.equal(resumed.reason, 'ok');
  assert.deepEqual(services.repo.listFolders(), before);
});
