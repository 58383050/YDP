// 23 (G-CAND-28)：不新增独立剩余磁盘空间保护；既有失败恢复、重试与系统磁盘错误处理保留，不强行删除文件或任务。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { downloadFixture, request, tick } from './_fixture.js';

const DOWNLOAD_DIR = path.resolve(import.meta.dirname, '../../../src/server/download');

test('23 下载域无独立剩余磁盘空间保护逻辑', () => {
  const files = fs.readdirSync(DOWNLOAD_DIR).filter((f) => f.endsWith('.js'));
  assert.ok(files.length > 0);
  const combined = files.map((f) => fs.readFileSync(path.join(DOWNLOAD_DIR, f), 'utf8')).join('\n');
  assert.equal(/\bstatfs\b|diskSpace|freeSpace|checkDiskSpace|minFreeBytes/i.test(combined), false);
});

test('23 磁盘写入失败保留任务继续重试，不强行删除任务或既有文件', async (t) => {
  let failWrite = true;
  const f = downloadFixture(t, {
    transfer: async () => {
      if (failWrite) {
        const err = new Error('ENOSPC: no space left on device');
        err.code = 'ENOSPC';
        throw err;
      }
      return { bytes: Buffer.from([1, 2, 3]) };
    },
  });
  f.service.start();
  const { task } = await f.controls.request(request());
  await tick();
  await tick();

  const failed = f.repo.getTask(task.id);
  assert.equal(failed.status, 'failed');
  assert.ok(failed.attempts >= 1, '失败任务保留在队列等待重试');

  failWrite = false;
  await f.schedule.flush();
  await tick();
  await tick();
  assert.equal(f.repo.getTask(task.id).status, 'completed', '恢复后自动重试完成');
});
