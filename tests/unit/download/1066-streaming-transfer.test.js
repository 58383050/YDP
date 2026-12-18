// 1066/DL-01：分块流式取件、块间停滞计时、完整性校验、扩展名与目标路径同源。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { httpStream } from '../../../src/server/platform/http-get.js';
import { createHttpTransfer } from '../../../src/server/download/transfer.js';
import { createOriginalSink } from '../../../src/server/download/writer.js';
import { withExtension } from '../../../src/server/download/naming.js';
import { downloadFixture, request, tick } from './_fixture.js';

function responseOf(chunks, { contentLength = null, stallAfter = -1, stallMs = 0 } = {}) {
  let i = 0;
  const stream = new ReadableStream({
    async pull(controller) {
      if (i === stallAfter) await new Promise((r) => setTimeout(r, stallMs));
      if (i >= chunks.length) {
        controller.close();
        return;
      }
      controller.enqueue(chunks[i]);
      i += 1;
    },
  });
  return {
    ok: true,
    status: 200,
    url: 'https://yande.re/original.jpg',
    body: stream,
    headers: { get: (name) => (name.toLowerCase() === 'content-length' ? contentLength : null) },
  };
}

test('1066 取件逐块交付，不整份进内存', async () => {
  const chunks = [new Uint8Array([1, 2]), new Uint8Array([3]), new Uint8Array([4, 5, 6])];
  const seen = [];
  const result = await httpStream('https://yande.re/original.jpg', {
    fetchImpl: async () => responseOf(chunks, { contentLength: 6 }),
    onChunk: async (chunk) => seen.push([...chunk]),
  });
  assert.deepEqual(seen, [[1, 2], [3], [4, 5, 6]], '每块各自交付；合成一块即失败');
  assert.equal(result.bytes, 6);
});

test('1066 块间停滞按 idle 时限失败，且错误可区分于总超时', async () => {
  await assert.rejects(
    httpStream('https://yande.re/original.jpg', {
      timeoutMs: 5000,
      idleTimeoutMs: 20,
      fetchImpl: async () => responseOf([new Uint8Array([1])], { stallAfter: 1, stallMs: 200 }),
      onChunk: async () => {},
    }),
    /download_idle_timeout/,
  );
});

test('1066 实际字节与 Content-Length 不符即失败，不落半份文件', async (t) => {
  await assert.rejects(
    httpStream('https://yande.re/original.jpg', {
      fetchImpl: async () => responseOf([new Uint8Array([1, 2, 3])], { contentLength: 10 }),
      onChunk: async () => {},
    }),
    /download_size_mismatch/,
  );
  const dir = fs.mkdtempSync(path.join(process.env.TEMP ?? '.', 'r275-sink-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const sink = createOriginalSink({ root: dir, relPath: 'a/b.jpg' });
  await sink.write(Buffer.from([1, 2, 3]));
  await sink.discard();
  assert.deepEqual(fs.readdirSync(path.join(dir, 'a')), [], '中止后不留临时文件');
});

test('1066 流式落盘经 transfer 返回真实尺寸与内容键', async (t) => {
  const dir = fs.mkdtempSync(path.join(process.env.TEMP ?? '.', 'r275-stream-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const verified = [];
  const transfer = createHttpTransfer({
    getStream: async (url, { onChunk }) => {
      for (const chunk of [Buffer.from([9, 9]), Buffer.from([7])]) await onChunk(chunk);
      return { ok: true, status: 200 };
    },
    openSink: (task) => createOriginalSink({ root: dir, relPath: task.target_rel_path }),
    verifyStreamed: async (tempPath) => verified.push(fs.statSync(tempPath).size),
  });
  const result = await transfer({ url: 'https://yande.re/original.jpg', stream: 1, target_rel_path: 'a/b.jpg' });
  assert.deepEqual(verified, [3], '落盘后按文件校验尺寸');
  assert.equal(result.staged.commit().fileSize, 3);
  assert.deepEqual(fs.readFileSync(path.join(dir, 'a/b.jpg')), Buffer.from([9, 9, 7]));
});

test('1066 选定版本真实扩展名回写目标路径', async (t) => {
  assert.equal(withExtension('画师甲/1 p0 画师甲.png', 'jpg'), '画师甲/1 p0 画师甲.jpg');
  assert.equal(withExtension('画师甲/D_1 画师甲.png', 'webp'), '画师甲/D_1 画师甲.webp');

  const bytes = Buffer.from([1, 2, 3]);
  const f = downloadFixture(t, { transfer: async () => ({ bytes }) });
  f.service.start();
  const created = await f.controls.request(
    request({
      workId: 5,
      sourcePid: '810200',
      ext: 'png',
      url: 'https://yande.re/original.png',
      originalSize: 40000000,
      targetRelPath: '画师甲/yande.re 810200.png',
      candidates: [
        { source: 'Y', url: 'https://yande.re/original.png', type: 'original', size: 40000000, width: 2000, height: 1000 },
        { source: 'Y', url: 'https://yande.re/static.jpg', type: 'static', size: 30000000, width: 2000, height: 1000 },
      ],
    }),
  );
  assert.equal(created.created, true, '扩展名对齐后正常建任务');
  assert.equal(created.task.target_rel_path, '画师甲/yande.re 810200 画师甲.jpg');
  assert.equal(created.task.ext, 'jpg');
  await tick();
  await tick();
  assert.equal(f.repo.getTask(created.task.id).status, 'completed');
  assert.deepEqual(fs.readFileSync(path.join(f.libraryRoot, '画师甲/yande.re 810200 画师甲.jpg')), bytes);
});

test('1066 流式失败不留半份文件，按既有重试链恢复为成功', async (t) => {
  const dir = fs.mkdtempSync(path.join(process.env.TEMP ?? '.', 'r275-recover-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  let attempt = 0;
  const transfer = createHttpTransfer({
    getStream: async (url, { onChunk }) => {
      attempt += 1;
      await onChunk(Buffer.from([1, 2]));
      if (attempt === 1) throw new Error('download_idle_timeout');
      await onChunk(Buffer.from([3]));
      return { ok: true, status: 200 };
    },
    openSink: (task) => createOriginalSink({ root: dir, relPath: task.target_rel_path }),
  });
  const task = { url: 'https://yande.re/original.jpg', stream: 1, target_rel_path: 'a/b.jpg' };

  await assert.rejects(transfer(task), /download_idle_timeout/);
  assert.deepEqual(fs.readdirSync(path.join(dir, 'a')), [], '首跑失败不留临时文件');
  const recovered = await transfer(task);
  assert.equal(recovered.staged.commit().fileSize, 3);
  assert.deepEqual(fs.readFileSync(path.join(dir, 'a/b.jpg')), Buffer.from([1, 2, 3]));
});
