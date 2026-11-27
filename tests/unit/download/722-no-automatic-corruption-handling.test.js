// 722：本地原图损坏由用户自行处理；不新增自动检测、自动重下、自动修复或强制替换。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { downloadFixture, request } from './_fixture.js';

const CORRUPT = Buffer.from('not-an-image-but-local-original');

test('722 损坏本地原图不被自动检测/重下/修复，文件原样保留', async (t) => {
  const f = downloadFixture(t);
  const relPath = request().targetRelPath;
  const abs = path.join(f.libraryRoot, relPath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, CORRUPT);

  const result = await f.controls.request(request());
  assert.equal(result.created, false);
  assert.equal(result.reason, 'local_complete');
  assert.equal(f.repo.listTasks().length, 0, '无自动重下任务');
  assert.deepEqual(fs.readFileSync(abs), CORRUPT, '未自动修复或替换');

  fs.rmSync(abs);
  assert.equal((await f.controls.request(request())).created, true, '用户自行处置后仍可主动重下');
});

test('722 下载域不提供自动损坏处理公开面', async (t) => {
  const f = downloadFixture(t);
  for (const name of [
    'verifyLocalOriginal',
    'repairLocalOriginal',
    'redownloadCorrupt',
    'replaceLocalOriginal',
  ]) {
    assert.equal(f.service[name], undefined, `无 ${name}`);
  }
});
