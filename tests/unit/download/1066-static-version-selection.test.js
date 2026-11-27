// 1066：32MiB 同尺寸小版本优先；原字节与真实扩展名保留；无小版时不设 30 秒硬总超时。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { selectDownloadVersion } from '../../../src/server/download/source-selection.js';
import { createHttpTransfer } from '../../../src/server/download/transfer.js';
import { createOriginalSink } from '../../../src/server/download/writer.js';
import { downloadFixture, request, tick } from './_fixture.js';

test('1066 32MiB 是同尺寸小版触发阈值，不是下载上限', () => {
  assert.equal(selectDownloadVersion({ url: 'https://files.yande.re/a.jpg', originalSize: 33554432 }).stream, false);
  const atLimit = selectDownloadVersion({
    candidates: [
      { source: 'Y', url: 'https://yande.re/original.jpg', type: 'original', size: 33554432, width: 2000, height: 1000 },
    ],
  });
  assert.equal(atLimit.url, 'https://yande.re/original.jpg');
  assert.equal(atLimit.lossy, false);
  assert.equal(atLimit.stream, false);
});

test('1066 大原始文件优先合格同尺寸更小静态版，拒绝 sample/缩略图', () => {
  const selection = selectDownloadVersion({
    candidates: [
      { source: 'Y', url: 'https://yande.re/original.jpg', type: 'original', size: 40000000, width: 2000, height: 1000 },
      { source: 'Y', url: 'https://yande.re/sample.jpg', type: 'sample', size: 1000000, width: 2000, height: 1000 },
      { source: 'Y', url: 'https://yande.re/thumb.jpg', type: 'thumbnail', size: 2000000, width: 900, height: 450 },
      { source: 'Y', url: 'https://yande.re/static.jpg', type: 'static', size: 30000000, width: 2000, height: 1000 },
    ],
  });
  assert.equal(selection.url, 'https://yande.re/static.jpg');
  assert.equal(selection.lossy, true);
  assert.equal(selection.stream, false);
  assert.deepEqual(
    { width: selection.expectedWidth, height: selection.expectedHeight },
    { width: 2000, height: 1000 },
    '替代小版把与原件同尺寸的承诺随选择结果带出',
  );
});

test('1066 无合格同尺寸小版时走流式取件，总时限与块间时限分别设定', async () => {
  const original = selectDownloadVersion({
    candidates: [
      { source: 'P', url: 'https://i.pximg.net/original.jpg', type: 'original', size: 67108865, width: 3000, height: 2000 },
    ],
  });
  assert.equal(original.stream, true);
  const streamCalls = [];
  let bufferedCalls = 0;
  const dir = fs.mkdtempSync(path.join(process.env.TEMP ?? '.', 'r275-1066-'));
  const transfer = createHttpTransfer({
    get: async () => {
      bufferedCalls += 1;
      return { ok: true, status: 200, body: new Uint8Array([7]) };
    },
    getStream: async (url, options) => {
      streamCalls.push(options);
      await options.onChunk(new Uint8Array([7]));
      return { ok: true, status: 200 };
    },
    openSink: (task) => createOriginalSink({ root: dir, relPath: task.target_rel_path }),
  });
  const result = await transfer({ url: original.url, stream: original.stream, target_rel_path: 'a/b.jpg' });
  assert.equal(bufferedCalls, 0, '大文件不得退回全量缓冲取件');
  assert.ok(streamCalls[0].timeoutMs > 30000, `总时限须长于 30 秒：${streamCalls[0].timeoutMs}`);
  assert.ok(streamCalls[0].idleTimeoutMs > 0 && streamCalls[0].idleTimeoutMs < streamCalls[0].timeoutMs,
    '块间停滞计时独立于总时限');
  assert.equal(result.staged.commit().fileSize, 1, '取件只交付待提交结果，提交归执行器');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('1066 选中版本经服务落任务、保留原字节与扩展名', async (t) => {
  const bytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
  const f = downloadFixture(t, {
    transfer: async (task) => {
      assert.equal(task.url, 'https://yande.re/static.jpg');
      return { bytes };
    },
  });
  f.service.start();
  const { task } = await f.controls.request(
    request({
      workId: 810100,
      sourcePid: '810100',
      url: 'https://yande.re/original.jpg',
      originalSize: 40000000,
      targetRelPath: '画师甲/yande.re 810100.jpg',
      candidates: [
        { source: 'Y', url: 'https://yande.re/original.jpg', type: 'original', size: 40000000, width: 2000, height: 1000 },
        { source: 'Y', url: 'https://yande.re/static.jpg', type: 'static', size: 30000000, width: 2000, height: 1000 },
      ],
    }),
  );
  await tick();
  await tick();
  const done = f.repo.getTask(task.id);
  assert.equal(done.status, 'completed');
  assert.equal(done.lossy, 1);
  assert.equal(done.ext, 'jpg');
  assert.deepEqual(
    fs.readFileSync(path.join(f.libraryRoot, done.target_rel_path)),
    bytes,
    '选定版本原字节未转换',
  );
});
