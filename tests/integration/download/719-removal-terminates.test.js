// 719：经库域真实移除路径终止该画师未完成下载任务。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { downloadIntegrationFixture, makeFolder } from './_fixture.js';

test('719 移除画师文件夹后该画师未完成下载任务终止，其他画师不受影响', async (t) => {
  let artistIds = null;
  const f = downloadIntegrationFixture(t, {
    resolveCard: async (card) => ({
      artistId: card.workId === 144510338 ? artistIds?.a : artistIds?.b,
      artistName: card.workId === 144510338 ? '画师甲' : '画师乙',
      sourcePid: String(card.workId),
      url: `https://i.pximg.net/img-original/img/2024/01/01/00/00/00/${card.workId}_p1.jpg`,
    }),
  });
  makeFolder(f.libraryRoot, '画师甲', { '144510338 p0 画师甲.jpg': Buffer.from([1]) });
  makeFolder(f.libraryRoot, '画师乙', { '150385156 p0 画师乙.jpg': Buffer.from([2]) });
  await f.library.scanner.scan();
  const a = f.library.repo.findFolderByRelPath('画师甲').artist_id;
  const b = f.library.repo.findFolderByRelPath('画师乙').artist_id;
  artistIds = { a, b };
  const own = await f.service.requestCard({ workId: 144510338, pageKey: 'p1' });
  const other = await f.service.requestCard({ workId: 150385156, pageKey: 'p1' });
  fs.rmSync(path.join(f.libraryRoot, '画师甲'), { recursive: true, force: true });
  const scan = await f.library.scanner.scan();
  assert.deepEqual(scan.removedFolders, ['画师甲']);
  assert.equal(f.repo.getTask(own.task.id).status, 'aborted');
  assert.equal(f.repo.getTask(other.task.id).status, 'pending', '其他画师任务保留');
});
