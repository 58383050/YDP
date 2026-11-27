// B05 M4 单测：动画类图片排除（方案 §5.2／§6 行 695）。
// 判定按内容字节而非扩展名：ugoira(.zip)、多帧 GIF、含 ANIM/ANMF 的 WebP 判为动图；
// 静态 GIF/静态 WebP 按普通图片放行；其他类型不判动图（不伪造类型）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { isAnimatable, sniffContentType } from '../../../src/server/image/format.js';

// GIF 构造（按真实块结构）：逻辑屏幕描述符 7 字节后接 N 个图像描述符块。
function gif(frames) {
  const head = Buffer.from('GIF89a', 'ascii');
  const lsd = Buffer.from([0x01, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00]);
  const parts = [head, lsd];
  for (let i = 0; i < frames; i += 1) {
    parts.push(Buffer.from([0x2c, 0, 0, 0, 0, 1, 0, 1, 0, 0])); // 图像描述符（无局部色表）
    parts.push(Buffer.from([0x02, 0x02, 0x4c, 0x01, 0x00])); // LZW 最小码长＋数据子块＋结束
  }
  parts.push(Buffer.from([0x3b])); // trailer
  return new Uint8Array(Buffer.concat(parts));
}

function webp(chunkId, payloadLength) {
  const payload = new Uint8Array(payloadLength);
  const riff = Buffer.alloc(12);
  riff.write('RIFF', 0, 'ascii');
  riff.writeUInt32LE(4 + 8 + payloadLength, 4);
  riff.write('WEBP', 8, 'ascii');
  const chunk = Buffer.alloc(8);
  chunk.write(chunkId, 0, 'ascii');
  chunk.writeUInt32LE(payloadLength, 4);
  return new Uint8Array(Buffer.concat([riff, chunk, Buffer.from(payload)]));
}

const ZIP = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0, 0, 0, 0]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0]);

test('695 动画类排除：ugoira(.zip)、动态 GIF、动态 WebP 判为动图', () => {
  assert.equal(isAnimatable({ url: 'https://i.pximg.net/a/1.zip', bytes: ZIP }), true, '.zip＝ugoira');
  assert.equal(isAnimatable({ contentType: 'application/zip', bytes: ZIP }), true);
  assert.equal(isAnimatable({ contentType: 'image/gif', bytes: gif(3) }), true, '多帧 GIF');
  assert.equal(isAnimatable({ contentType: 'image/webp', bytes: webp('ANIM', 6) }), true, 'WebP ANIM 块');
  assert.equal(isAnimatable({ contentType: 'image/webp', bytes: webp('ANMF', 6) }), true, 'WebP ANMF 块');
});

test('695 静态图放行：单帧 GIF、无动画块的 WebP、PNG/JPEG 均非动图', () => {
  assert.equal(isAnimatable({ contentType: 'image/gif', bytes: gif(1) }), false, '静态 GIF＝普通图片');
  assert.equal(isAnimatable({ contentType: 'image/webp', bytes: webp('VP8 ', 10) }), false, '静态 WebP 明文放行');
  assert.equal(isAnimatable({ contentType: 'image/png', bytes: PNG }), false);
  assert.equal(isAnimatable({ contentType: 'image/jpeg', bytes: JPEG }), false);
});

test('695 按内容判定：扩展名/声明类型与实际字节不一致时以字节为准', () => {
  // 声明为 image/jpeg 但字节是多帧 GIF → 仍然排除
  assert.equal(isAnimatable({ contentType: 'image/jpeg', url: 'https://x/a.jpg', bytes: gif(2) }), true);
  // 声明为 image/gif 但字节是单帧 → 放行
  assert.equal(isAnimatable({ contentType: 'image/gif', bytes: gif(1) }), false);
});

test('内容类型嗅探：四族图像＋zip，未知归 octet-stream', () => {
  assert.equal(sniffContentType(PNG), 'image/png');
  assert.equal(sniffContentType(JPEG), 'image/jpeg');
  assert.equal(sniffContentType(gif(1)), 'image/gif');
  assert.equal(sniffContentType(webp('VP8 ', 4)), 'image/webp');
  assert.equal(sniffContentType(ZIP), 'application/zip');
  assert.equal(sniffContentType(new Uint8Array([1, 2, 3])), 'application/octet-stream');
});
test('695 内容权威：声明类型/扩展名与实际字节错配时一律按字节判定', () => {
  // 含 ANIM 块的 WebP 被声明为 GIF（本轮阻断的原始反例）→ 仍排除
  assert.equal(isAnimatable({ contentType: 'image/gif', bytes: webp('ANIM', 6) }), true);
  // 多帧 GIF 被声明为 WebP → 仍排除
  assert.equal(isAnimatable({ contentType: 'image/webp', bytes: gif(3) }), true);
  // 静态 WebP 被声明为 GIF / 静态 GIF 被声明为 WebP → 都放行（不按声明改判）
  assert.equal(isAnimatable({ contentType: 'image/gif', bytes: webp('VP8 ', 10) }), false);
  assert.equal(isAnimatable({ contentType: 'image/webp', bytes: gif(1) }), false);
  // PNG 字节只因 URL 后缀 .zip 不得被判动图（静态图误排除）
  assert.equal(isAnimatable({ contentType: 'image/png', url: 'https://example.invalid/a.zip', bytes: PNG }), false);
  // ZIP 字节（ugoira）即使声明为图片仍排除
  assert.equal(isAnimatable({ contentType: 'image/png', bytes: ZIP }), true);
});
