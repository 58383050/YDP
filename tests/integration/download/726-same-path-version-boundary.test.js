// 726/GM-207：同路径不等于同版本——路径上的旧文件只有字节摘要与本次内容键全等才可短路。
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadIntegrationFixture } from './_fixture.js';

const md5 = (bytes) => crypto.createHash('md5').update(bytes).digest('hex');
const REL = '画师甲/144510338 p0 画师甲.jpg';

test('726 同路径同内容跳过；同路径异内容（新旧两版）必须建任务', async (t) => {
  const oldBytes = Buffer.from('version-old-bytes');
  const newBytes = Buffer.from('version-new-bytes');
  const oldKey = md5(oldBytes);
  const newKey = md5(newBytes);
  let contentKey = oldKey;
  const f = downloadIntegrationFixture(t, {
    resolveCard: async () => ({
      artistId: 1,
      artistName: '画师甲',
      sourcePid: '144510338',
      url: 'https://i.pximg.net/img-original/144510338_p0.jpg',
      contentKey,
    }),
  });
  const abs = path.join(f.libraryRoot, REL);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, oldBytes);
  f.library.repo.upsertFile({
    artistId: 1,
    relPath: REL,
    present: 1,
    owned: 1,
    contentKey: oldKey,
  });

  const same = await f.service.requestCard({ workId: 144510338, pageKey: null });
  assert.equal(same.created, false);
  assert.equal(same.reason, 'local_complete', '同路径同内容：仍按本地完成跳过');
  assert.equal(f.repo.listTasks().length, 0);

  contentKey = newKey;
  const newer = await f.service.requestCard({ workId: 144510338, pageKey: null });
  assert.equal(newer.created, true, '同路径异内容：新版本不得被旧文件短路');
  assert.equal(newer.task.content_key, newKey);
  assert.equal(f.repo.listTasks().length, 1);
});
