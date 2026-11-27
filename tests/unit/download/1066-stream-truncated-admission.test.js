// 1066：没有字节声明的流式取件也要能识别截断——元信息通过不等于图片完整。
// 生产链：真实 sharp 图 → createHttpTransfer → 真实落盘 sink → 真实文件准入。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { createHttpTransfer } from '../../../src/server/download/transfer.js';
import { createOriginalSink } from '../../../src/server/download/writer.js';
import { assertOriginalFileAdmission } from '../../../src/server/download/size-admission.js';

async function pngOf(width, height) {
  return sharp({ create: { width, height, channels: 3, background: '#a2c063' } }).png().toBuffer();
}

function tempRoot(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b06-trunc-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}

function transferOf(root, body) {
  return createHttpTransfer({
    getStream: async (_url, { onChunk }) => {
      await onChunk(body);
      return { ok: true, status: 200, contentLength: null };
    },
    openSink: (task) => createOriginalSink({ root, relPath: task.target_rel_path }),
    verifyStreamed: assertOriginalFileAdmission,
  });
}

test('1066 无 Content-Length 的截断原图不得结为完整，临时文件一并清除', async (t) => {
  const full = await pngOf(1700, 770);
  const truncated = full.subarray(0, Math.floor(full.length / 2));
  const root = tempRoot(t);

  await assert.rejects(
    transferOf(root, truncated)({ url: 'https://yande.re/900.png', stream: 1, target_rel_path: 'a/b.png' }),
    /download_/,
    '截断字节流必须进入失败路径，不得以元信息通过结为完成',
  );
  assert.deepEqual(fs.readdirSync(path.join(root, 'a')), [], '拒绝后不留临时文件');
});

test('1066 完整原图在同一路径上仍成功并可提交', async (t) => {
  const full = await pngOf(1700, 770);
  const root = tempRoot(t);
  const result = await transferOf(root, full)({
    url: 'https://yande.re/900.png',
    stream: 1,
    target_rel_path: 'a/b.png',
  });
  assert.equal(result.staged.commit().fileSize, full.length);
  assert.deepEqual(fs.readFileSync(path.join(root, 'a/b.png')), full);
});
