// 画师移除编排集成用例（570/576/581/582/583/584）。
// 库域只清在册登记；封面缓存/下载记录/相似关系/任务终止的执行证据分别在 B06/B05/B04（§13.1 移交）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { libraryFixture, makeFolder, listTree, sha256 } from './_fixture.js';
import { listArtistPanel } from '../../../src/server/artist-panel/query.js';

const A = Buffer.from([1, 1, 1]);
const B = Buffer.from([2, 2, 2]);
const C = Buffer.from([3, 3, 3]);

function hashes(root) {
  return listTree(root).map((f) => f.hash).sort();
}

test('570 确认文件夹被移除后清除画师管理项与关联状态，不凭旧记录复活，范围限于该画师', async (t) => {
  const { libraryRoot, identityRepo, services } = libraryFixture(t);
  makeFolder(libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': A });
  makeFolder(libraryRoot, '画师乙', { '150385156 p0 画师乙.jpg': B });
  await services.scanner.scan();
  const a = services.repo.findFolderByRelPath('画师甲').artist_id;
  const b = services.repo.findFolderByRelPath('画师乙').artist_id;
  // 旧记录证据：经真实 API 给画师甲加旧别名与旧账号
  identityRepo.addName({ artistId: a, name: '历史别名' });
  identityRepo.addAccount({ artistId: a, platform: 'p', accountUid: 'uid-old', displayName: '旧账号' });
  // 未确认前不提前移除（583(3)）
  assert.equal(services.removal.removeArtist({ artistId: a, confirmed: false }).removed, false);
  assert.notEqual(identityRepo.getArtist(a), null);
  fs.rmSync(path.join(libraryRoot, '画师甲'), { recursive: true, force: true });
  const r = await services.scanner.scan();
  assert.deepEqual(r.removedFolders, ['画师甲']);
  // (1) 清除画师管理项与关联状态
  assert.equal(services.repo.getFolder(a), null);
  assert.equal(identityRepo.getArtist(a), null);
  assert.deepEqual(services.repo.listFiles(a), []);
  assert.deepEqual(identityRepo.listNames(a), [], '旧别名已清除');
  assert.deepEqual(identityRepo.listAccounts(a), [], '旧账号已清除');
  // (3) 清除范围限于该画师，不波及其他画师
  assert.notEqual(services.repo.getFolder(b), null);
  assert.notEqual(identityRepo.getArtist(b), null);
  // (2) 不凭旧记录自动复活：重新添加生成新画师记录，旧别名/旧账号不被复活
  makeFolder(libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': A });
  await services.scanner.scan();
  const fresh = services.repo.findFolderByRelPath('画师甲');
  assert.notEqual(fresh, null, '重新添加生成新画师记录');
  const newA = fresh.artist_id;
  assert.notEqual(identityRepo.getArtist(newA), null);
  assert.deepEqual(identityRepo.listNames(newA).map((n) => n.name), ['画师甲'], '旧别名不复活');
  assert.deepEqual(identityRepo.listAccounts(newA), [], '旧账号不复活');
});

test('576 移除画师时其登记项被清理，不删除本地正式原图、不影响其他画师（缓存实现移交 B06）', async (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': A });
  makeFolder(libraryRoot, '画师乙', { '150385156 p0 画师乙.jpg': B });
  await services.scanner.scan();
  const a = services.repo.findFolderByRelPath('画师甲').artist_id;
  const b = services.repo.findFolderByRelPath('画师乙').artist_id;
  const bHashes = hashes(path.join(libraryRoot, '画师乙'));
  const bRows = services.repo.listFiles(b);
  fs.rmSync(path.join(libraryRoot, '画师甲'), { recursive: true, force: true });
  await services.scanner.scan();
  // (1) 该画师登记项清理（普通封面缓存条目实现归 B06）
  assert.deepEqual(services.repo.listFiles(a), []);
  assert.equal(services.repo.getFolder(a), null);
  // (2) 不删除本地正式原图（文件哈希断言）
  assert.deepEqual(hashes(path.join(libraryRoot, '画师乙')), bHashes);
  // (3) 其他画师缓存与文件不受影响
  assert.deepEqual(services.repo.listFiles(b), bRows);
});

test('581 移除画师只终止该画师相关任务，其他画师任务继续，收敛终止不留悬挂', async (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': A });
  makeFolder(libraryRoot, '画师乙', { '150385156 p0 画师乙.jpg': B });
  await services.scanner.scan();
  const a = services.repo.findFolderByRelPath('画师甲').artist_id;
  const b = services.repo.findFolderByRelPath('画师乙').artist_id;
  const bRows = services.repo.listFiles(b);
  // (1) 移除只作用于该画师（任务终止执行面归 B04）
  const r = services.removal.removeArtist({ artistId: a, confirmed: true });
  assert.equal(r.removed, true);
  assert.equal(services.repo.getFolder(a), null);
  assert.deepEqual(services.repo.listFiles(a), []);
  // (2) 其他画师任务继续运行不受影响
  assert.notEqual(services.repo.getFolder(b), null);
  assert.deepEqual(services.repo.listFiles(b), bRows);
  // (3) 收敛终止，不留悬挂：重复移除不报错、无待重试残留
  const again = services.removal.removeArtist({ artistId: a, confirmed: true });
  assert.equal(again.removed, false);
  assert.equal(again.reason, 'already_removed');
  assert.equal(services.renamer.pending(), null);
});

test('582 清除该画师历史登记，不清理其他画师、不删除库外原图、清理可重入', async (t) => {
  const { dir, libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': A });
  makeFolder(libraryRoot, '画师乙', { '150385156 p0 画师乙.jpg': B });
  await services.scanner.scan();
  const a = services.repo.findFolderByRelPath('画师甲').artist_id;
  const b = services.repo.findFolderByRelPath('画师乙').artist_id;
  const bRows = services.repo.listFiles(b);
  // 库外原图（不在图库根内）
  const outside = path.join(dir, 'outside');
  fs.mkdirSync(outside);
  fs.writeFileSync(path.join(outside, 'keep.jpg'), C);
  const outsideHash = sha256(path.join(outside, 'keep.jpg'));
  fs.rmSync(path.join(libraryRoot, '画师甲'), { recursive: true, force: true });
  await services.scanner.scan();
  // (1) 清除该画师登记（作品元数据/下载/相似记录执行面归 B05/B06）
  assert.deepEqual(services.repo.listFiles(a), []);
  // (2) 不清理其他画师任何记录
  assert.deepEqual(services.repo.listFiles(b), bRows);
  // (3) 不删除库外原图
  assert.equal(fs.existsSync(path.join(outside, 'keep.jpg')), true);
  assert.equal(sha256(path.join(outside, 'keep.jpg')), outsideHash);
  // (4) 清理可重入，重复移除不报错
  assert.doesNotThrow(() => services.removal.removeArtist({ artistId: a, confirmed: true }));
});

test('583 确认移除后当前会话内画师即从列表消失，不要求重启，未确认前不提前移除', async (t) => {
  const { identityRepo, services } = libraryFixture(t);
  makeFolder(services.pathConfig.status().root, '画师甲', { '144510338 p0 画师甲.jpg': A });
  makeFolder(services.pathConfig.status().root, '画师乙', { '150385156 p0 画师乙.jpg': B });
  await services.scanner.scan();
  const a = services.repo.findFolderByRelPath('画师甲').artist_id;
  const b = services.repo.findFolderByRelPath('画师乙').artist_id;
  assert.ok(listArtistPanel(identityRepo).artists.some((x) => x.artistId === a));
  // (3) 未确认前不提前移除
  services.removal.removeArtist({ artistId: a, confirmed: false });
  assert.ok(listArtistPanel(identityRepo).artists.some((x) => x.artistId === a));
  // (1)(2) 确认移除后当前会话内即从列表消失，不需重启或手动刷新
  services.removal.removeArtist({ artistId: a, confirmed: true });
  const after = listArtistPanel(identityRepo).artists.map((x) => x.artistId);
  assert.equal(after.includes(a), false);
  assert.ok(after.includes(b));
});

test('584 不新增强制关闭大图预览的行为，行为清单断言无新增关闭调用', (t) => {
  const { services } = libraryFixture(t);
  const dir = path.join('src', 'server', 'library');
  const CLOSE = /closePreview|close_preview|关闭.*预览|preview.*close|forceClose/i;
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.js'))) {
    assert.equal(CLOSE.test(fs.readFileSync(path.join(dir, f), 'utf8')), false, `${f} 不得新增关闭预览行为`);
  }
  // 预览生命周期沿用既有预览规则：移除编排只清登记，不自拟关闭时机
  // M4（§10）：attributionRepo 注入后 cleanups 增至 3（归属/参与/待核清理，clearForArtist）
  assert.equal(services.removal.cleanupCount(), 3);
});
