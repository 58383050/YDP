// 720/1066：完整性校验拒绝后临时文件清除、执行槽释放、任务进入重试；不得停在 running。
// 第三阶段裁决：固定 1700x770 门槛取消，拒绝理由改为截断/不可解码，保留清理与重试语义。
// 生产链：真实 httpStream 分块 → 真实 sink 落盘 → 真实文件尺寸准入 → 执行器重试。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { createHttpTransfer } from '../../../src/server/download/transfer.js';
import { createOriginalSink } from '../../../src/server/download/writer.js';
import { assertOriginalFileAdmission } from '../../../src/server/download/size-admission.js';
import { downloadFixture, request } from './_fixture.js';
import { reach } from '../../_download-task-wait.mjs';

function responseOf(bytes) {
  let sent = false;
  const stream = new ReadableStream({
    pull(controller) {
      if (sent) {
        controller.close();
        return;
      }
      sent = true;
      controller.enqueue(bytes);
    },
  });
  return {
    ok: true,
    status: 200,
    url: 'https://yande.re/original.png',
    body: stream,
    headers: { get: () => null },
  };
}

test('720 流式尺寸拒绝：清临时文件、释放执行槽、按既有语义重试', async (t) => {
  const full = await sharp({ create: { width: 160, height: 90, channels: 3, background: '#111' } })
    .png()
    .toBuffer();
  const truncated = full.subarray(0, Math.floor(full.length / 2));
  const ok = await sharp({ create: { width: 160, height: 90, channels: 3, background: '#222' } })
    .png()
    .toBuffer();
  let served = truncated;
  let fetchCalls = 0;
  const f = downloadFixture(t, { concurrency: 1 });
  const transfer = createHttpTransfer({
    getStream: async (url, { onChunk }) => {
      fetchCalls += 1;
      const res = responseOf(served);
      const reader = res.body.getReader();
      for (;;) {
        const part = await reader.read();
        if (part.done) break;
        await onChunk(part.value);
      }
      return { ok: true, status: 200, contentLength: null };
    },
    openSink: (task) => createOriginalSink({ root: f.libraryRoot, relPath: task.target_rel_path }),
    verifyStreamed: assertOriginalFileAdmission,
  });
  const svc = f.restart({ transfer, concurrency: 1 });
  svc.start();

  const { task } = await svc.controls.request(
    request({
      workId: 9200,
      sourcePid: '9200',
      ext: 'png',
      url: 'https://yande.re/original/9200.png',
      targetRelPath: '画师甲/yande.re 9200.png',
      originalSize: 40000000,
    }),
  );
  assert.equal(task.stream, 1, '超阈值无小版必须走流式');

  await reach(f.repo, task.id, 'failed');
  const rejected = f.repo.getTask(task.id);
  assert.equal(rejected.status, 'failed', '截断字节必须收尾为失败，不得停在 running');
  assert.equal(rejected.attempts, 1);
  assert.equal(f.repo.getTask(task.id).status, 'failed', '完整性拒绝后执行槽释放，任务进入失败终态');
  assert.deepEqual(
    fs.readdirSync(path.join(f.libraryRoot, '画师甲')).filter((name) => name.includes('.part-')),
    [],
    '临时文件必须清除',
  );
  assert.equal(fs.existsSync(path.join(f.libraryRoot, task.target_rel_path)), false, '不得落正式文件');
  assert.equal(f.schedule.size, 1, '按既有任务机制排入重试，不暂停不取消');

  served = ok;
  await f.schedule.flush();
  await reach(f.repo, task.id, 'completed');
  assert.equal(f.repo.getTask(task.id).status, 'completed', '重试取到完整小图后完成');
  assert.equal(fs.statSync(path.join(f.libraryRoot, task.target_rel_path)).size, ok.length);
  assert.equal(fetchCalls, 2);
});
