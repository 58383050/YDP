// 720/714/1031：验证阶段的文件读取故障必须成为可观测的任务失败终态，
// 清理临时文件后按既有重试链恢复；不得以未捕获的流错误终止进程。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { createHttpTransfer } from '../../../src/server/download/transfer.js';
import { createOriginalSink } from '../../../src/server/download/writer.js';
import { assertOriginalFileAdmission } from '../../../src/server/download/size-admission.js';
import { downloadFixture, request, tick } from './_fixture.js';

async function until(done) {
  for (let i = 0; i < 500 && !done(); i += 1) await tick();
}

function streamRequest() {
  return request({
    workId: 9101,
    sourcePid: '9101',
    ext: 'png',
    url: 'https://yande.re/original/9101.png',
    targetRelPath: '画师甲/yande.re 9101.png',
    originalSize: 40000000,
  });
}

test('720 验证读取故障进入失败终态并清理，不终止进程，重试后成功', async (t) => {
  const png = await sharp({
    create: { width: 1701, height: 770, channels: 3, background: { r: 255, g: 255, b: 255 } },
  }).png().toBuffer();
  let root = null;
  let verifies = 0;
  const transfer = createHttpTransfer({
    headersOf: () => undefined,
    getStream: async (url, { onChunk }) => {
      await onChunk(png.subarray(0, 128));
      await onChunk(png.subarray(128));
      return { ok: true, status: 200 };
    },
    openSink: (task) => createOriginalSink({ root, relPath: task.target_rel_path }),
    // 首次验证时把文件移走再交给真正的验证器：模拟验证开始前文件已不在。
    verifyStreamed: async (tempPath) => {
      verifies += 1;
      if (verifies > 1) return assertOriginalFileAdmission(tempPath);
      const away = `${tempPath}.away`;
      fs.renameSync(tempPath, away);
      try {
        return await assertOriginalFileAdmission(tempPath);
      } finally {
        if (fs.existsSync(away)) fs.renameSync(away, tempPath);
      }
    },
  });
  const f = downloadFixture(t, { transfer, concurrency: 1 });
  root = f.libraryRoot;
  f.service.start();

  const { task } = await f.controls.request(streamRequest());
  await until(() => verifies > 0 && f.repo.getTask(task.id).status !== 'running');
  const failed = f.repo.getTask(task.id);
  assert.equal(failed.status, 'failed', '读取故障是可观测的失败终态');
  assert.equal(failed.attempts, 1, '失败按既有计数写入');
  assert.equal(f.repo.getTask(task.id).status, 'failed', '失败后执行槽释放，任务进入失败终态');
  assert.equal(fs.existsSync(path.join(f.libraryRoot, task.target_rel_path)), false);
  const leftovers = fs
    .readdirSync(path.join(f.libraryRoot, '画师甲'))
    .filter((name) => name.includes('.part-'));
  assert.deepEqual(leftovers, [], '失败后不留临时文件');

  for (let i = 0; i < 3; i += 1) await f.schedule.flush();
  await until(() => f.repo.getTask(task.id).status === 'completed');
  const done = f.repo.getTask(task.id);
  assert.equal(done.status, 'completed', '按既有语义重试至成功');
  assert.equal(done.attempts, 1, 'attempts 只记失败次数，成功不清零也不虚增');
  assert.equal(verifies, 2, '同一任务经第二次验证后提交');
  assert.deepEqual(fs.readFileSync(path.join(f.libraryRoot, task.target_rel_path)), png);
  assert.equal(f.libraryRepo.getFile(1, task.target_rel_path).present, 1);
});
