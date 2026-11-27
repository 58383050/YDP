// 735：本地已有完整文件时自动跳过；不重复下载，不复制另一份，不替换既有文件。
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFixture, request } from './_fixture.js';

function snapshot(root) {
  const rows = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const abs = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        rows.push(`dir:${path.relative(root, abs)}`);
        walk(abs);
      } else {
        const digest = crypto.createHash('md5').update(fs.readFileSync(abs)).digest('hex');
        rows.push(`file:${path.relative(root, abs)}:${digest}`);
      }
    }
  };
  walk(root);
  return rows.sort();
}

function contentKeyOf(bytes) {
  return crypto.createHash('md5').update(bytes).digest('hex');
}

test('735 目标路径已有完整文件时跳过，不重下、不复制、不替换', async (t) => {
  const bytes = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
  const f = downloadFixture(t);
  const relPath = request().targetRelPath;
  const targetAbs = f.seedLocal(relPath, bytes);
  const before = snapshot(f.libraryRoot);

  const result = await f.controls.request(request({ targetRelPath: relPath }));
  assert.equal(result.created, false);
  assert.equal(result.reason, 'local_complete', '自动跳过，不做用户确认');
  assert.equal(f.repo.listTasks().length, 0, '不重复下载');
  assert.equal(f.transfers.length, 0, '取件未被调用');
  assert.deepEqual(fs.readFileSync(targetAbs), bytes, '不替换既有文件');
  assert.deepEqual(snapshot(f.libraryRoot), before, '不复制出新副本');
});

test('735 内容完全一致的本地文件在别处时跳过，不在目标路径复制一份', async (t) => {
  const bytes = Buffer.from('library-identical-original');
  const contentKey = contentKeyOf(bytes);
  const f = downloadFixture(t);
  const existingRel = '画师甲/111 p0 画师甲.jpg';
  const existingAbs = f.seedLocal(existingRel, bytes);
  const targetRel = '画师甲/9002 p0 画师甲.jpg';
  const targetAbs = path.join(f.libraryRoot, targetRel);
  assert.equal(fs.existsSync(targetAbs), false, '前提：目标路径没有文件');

  const result = await f.controls.request(
    request({ workId: 9002, targetRelPath: targetRel, contentKey }),
  );
  assert.equal(result.created, false);
  assert.equal(result.reason, 'local_complete');
  assert.equal(f.repo.listTasks().length, 0, '不重复下载');
  assert.equal(f.transfers.length, 0, '取件未被调用');
  assert.equal(fs.existsSync(targetAbs), false, '不复制一份到目标路径');
  assert.deepEqual(fs.readdirSync(path.dirname(existingAbs)), [path.basename(existingAbs)]);
  assert.deepEqual(fs.readFileSync(existingAbs), bytes, '既有文件原样保留');
});
