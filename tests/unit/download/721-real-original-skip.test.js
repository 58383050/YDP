// 721：本地已有真实完整原始文件时跳过正式重复下载；“真实”指磁盘文件，不是索引记录。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { downloadFixture, request } from './_fixture.js';

function seedOnDisk(f, relPath, bytes) {
  const abs = path.join(f.libraryRoot, relPath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, bytes);
  return abs;
}

test('721 目标路径已有真实原始文件（未登记索引）时跳过建任务', async (t) => {
  const f = downloadFixture(t);
  const relPath = request().targetRelPath;
  const bytes = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
  const abs = seedOnDisk(f, relPath, bytes);
  assert.equal(f.libraryRepo.getFile(1, relPath), null, '前提：索引里没有该文件');

  const result = await f.controls.request(request());
  assert.equal(result.created, false);
  assert.equal(result.reason, 'local_complete');
  assert.equal(f.repo.listTasks().length, 0, '不创建重复下载任务');
  assert.deepEqual(fs.readFileSync(abs), bytes, '不覆盖既有原图');
});

test('721 只有索引记录而磁盘文件缺失时不算真实完整，仍建任务重下', async (t) => {
  const f = downloadFixture(t);
  const relPath = request().targetRelPath;
  f.libraryRepo.upsertFile({ artistId: 1, relPath, present: 1, owned: 1 });

  const result = await f.controls.request(request());
  assert.equal(result.created, true);
  assert.equal(f.repo.listTasks().length, 1);
});
