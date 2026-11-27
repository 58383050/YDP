// 710：本地已有完整相同图片时跳过重复下载，保留已下载状态。
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFixture, request } from './_fixture.js';

test('710 本地同作品同页完整文件存在则跳过建任务，已下载状态不变', async (t) => {
  const f = downloadFixture(t);
  const relPath = '画师甲/144510338 p0 画师甲.jpg';
  f.seedLocal(relPath, Buffer.from([0xff, 0xd8, 0xff, 0x01]));
  const before = f.libraryRepo.getFile(1, relPath);

  const result = await f.controls.request(request({ targetRelPath: relPath }));
  assert.equal(result.created, false);
  assert.equal(result.reason, 'local_complete');
  assert.equal(f.repo.listTasks().length, 0, '不重复下载');
  assert.deepEqual(f.libraryRepo.getFile(1, relPath), before, '保留已下载状态');
});
