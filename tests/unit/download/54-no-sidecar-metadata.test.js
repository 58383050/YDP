// 54 (G-CAND-59)：不额外生成每张已下载原图的旁侧 JSON/文本元数据文件；不修改原图字节。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { downloadFixture, request, tick } from './_fixture.js';

test('54 正式下载仅保存原图字节，不生成旁侧 JSON/TXT 元数据文件', async (t) => {
  const originalBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4]);
  const f = downloadFixture(t, {
    transfer: async () => ({ bytes: originalBytes }),
  });
  f.service.start();
  const { task } = await f.controls.request(request());
  await tick();
  await tick();

  const done = f.repo.getTask(task.id);
  assert.equal(done.status, 'completed');
  const targetAbs = path.join(f.libraryRoot, done.target_rel_path);
  assert.deepEqual(fs.readFileSync(targetAbs), originalBytes, '原图字节未修改');

  const dir = path.dirname(targetAbs);
  const entries = fs.readdirSync(dir);
  assert.deepEqual(entries, [path.basename(targetAbs)], '不额外生成 .json/.txt/.meta 旁侧元数据文件');
});
