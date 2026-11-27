// 735/GM-287：本地已有完整同图时自动跳过——不重复下载、不复制、不替换既有文件。
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadIntegrationFixture } from './_fixture.js';

const md5 = (bytes) => crypto.createHash('md5').update(bytes).digest('hex');
const TARGET_REL = '画师甲/144510338 p0 画师甲.jpg';
const OTHER_REL = '画师甲/D_910 画师甲.jpg';

function seed(f, relPath, bytes, contentKey) {
  const abs = path.join(f.libraryRoot, relPath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, bytes);
  f.library.repo.upsertFile({ artistId: 1, relPath, present: 1, owned: 1, contentKey });
  return abs;
}

function snapshot(root) {
  const rows = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const abs = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        rows.push(`dir:${path.relative(root, abs)}`);
        walk(abs);
      } else {
        rows.push(`file:${path.relative(root, abs)}:${md5(fs.readFileSync(abs))}`);
      }
    }
  };
  walk(root);
  return rows.sort();
}

test('735 目标路径异键、他处同内容：跳过且不复制出新副本', async (t) => {
  const oldBytes = Buffer.from('previous-version-bytes');
  const wantedBytes = Buffer.from('current-version-bytes');
  let transfers = 0;
  const f = downloadIntegrationFixture(t, {
    resolveCard: async () => ({
      artistId: 1,
      artistName: '画师甲',
      sourcePid: '144510338',
      url: 'https://i.pximg.net/img-original/144510338_p0.jpg',
      contentKey: md5(wantedBytes),
    }),
    transfer: async () => {
      transfers += 1;
      return { bytes: wantedBytes };
    },
  });
  seed(f, TARGET_REL, oldBytes, md5(oldBytes));
  seed(f, OTHER_REL, wantedBytes, null);
  const before = snapshot(f.libraryRoot);

  const result = await f.service.requestCard({ workId: 144510338, pageKey: null });
  assert.equal(result.created, false);
  assert.equal(result.reason, 'local_complete');
  assert.equal(f.repo.listTasks().length, 0, '不重复下载');
  assert.equal(transfers, 0, '取件未被调用');
  assert.deepEqual(snapshot(f.libraryRoot), before, '不复制新副本、不替换既有文件');
  assert.deepEqual(
    fs.readdirSync(path.join(f.libraryRoot, '画师甲')).sort(),
    ['144510338 p0 画师甲.jpg', 'D_910 画师甲.jpg'],
  );
});
