// 720/1066：尺寸校验拒绝后临时文件清除、执行槽释放、任务进入重试；不得停在 running。
// 生产链：真实 httpStream 分块 → 真实 sink 落盘 → 真实文件尺寸准入 → 执行器重试。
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
  for (let i = 0; i < 800 && !done(); i += 1) await tick();
}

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
  const small = await sharp({ create: { width: 1699, height: 770, channels: 3, background: '#111' } })
    .png()
    .toBuffer();
  const ok = await sharp({ create: { width: 1700, height: 770, channels: 3, background: '#222' } })
    .png()
    .toBuffer();
  let served = small;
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

  await until(() => f.repo.getTask(task.id).status === 'failed');
  const rejected = f.repo.getTask(task.id);
  assert.equal(rejected.status, 'failed', '尺寸拒绝必须收尾为失败，不得停在 running');
  assert.equal(rejected.attempts, 1);
  assert.equal(f.repo.getTask(task.id).status, 'failed', '拒绝后执行槽释放，任务进入失败终态');
  assert.deepEqual(
    fs.readdirSync(path.join(f.libraryRoot, '画师甲')).filter((name) => name.includes('.part-')),
    [],
    '临时文件必须清除',
  );
  assert.equal(fs.existsSync(path.join(f.libraryRoot, task.target_rel_path)), false, '不得落正式文件');
  assert.equal(f.schedule.size, 1, '按既有任务机制排入重试，不暂停不取消');

  served = ok;
  await f.schedule.flush();
  await until(() => f.repo.getTask(task.id).status === 'completed');
  assert.equal(f.repo.getTask(task.id).status, 'completed', '重试取到达标尺寸后完成');
  assert.equal(fs.statSync(path.join(f.libraryRoot, task.target_rel_path)).size, ok.length);
  assert.equal(fetchCalls, 2);
});
